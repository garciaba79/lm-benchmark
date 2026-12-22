import { deleteEvaluation } from "../../db/associated.js";
import { loadModelDocuments } from "../../db/modelsStorage.js";
import { scenarioMarkedForDeletion } from "../../db/scenarioDeletion.js";
import { evaluationStore, jobStore } from "../../db/store.js";
import { pythonJson } from "../benchmark/jsonText.js";
import { isRecord, keyedRecords } from "../benchmark/records.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import {
	notificationDetail,
	recordNotification,
} from "../notifications/record.js";
import {
	cancelJob,
	type JobControl,
	type JobHandle,
	type JobLog,
	JobType,
	startJob,
} from "../process/job.js";
import { acquireWorkflowLock } from "../process/lock.js";
import { safeFilename } from "../scenarios/names.js";
import { activateSettings } from "../settings/runtime.js";
import type { EvaluationJsonInfo } from "../storage/evaluationFiles.js";
import { errorText } from "../utils.js";
import { createUsageLedger, type Judge, prepareJudge } from "./judge.js";
import { buildBatchMessage, repairMessage } from "./prompt.js";
import {
	blankResults,
	loadMessages,
	loadResultsDocument,
	mergeResults,
	orderedModel,
	parseEvaluation,
	ScoreError,
	scriptTps,
	sortModels,
	usageCounts,
} from "./scores.js";
import type {
	ChatMessage,
	EvaluateOptions,
	ResultsDocument,
	UsageCounts,
} from "./types.js";
import {
	conversationMarkdown,
	resultsMarkdown,
	withEvaluationStatus,
} from "./view.js";

export type { EvaluateOptions };

type Log = JobLog;

const storage = evaluationStore();

let busy = false;

export function cancel(handle: JobHandle): void {
	cancelJob(handle);
}

export function run(options: EvaluateOptions = {}): JobHandle {
	return startJob(
		async (log, control) => {
			if (busy) {
				log(messages.evaluate.alreadyRunning);
				await recordEvaluateFailure(
					options,
					messages.evaluate.alreadyRunning,
					log,
				);
				throw new Error(messages.evaluate.alreadyRunning);
			}
			busy = true;
			let release: (() => void) | undefined;
			try {
				try {
					release = acquireWorkflowLock(
						"evaluate",
						messages.evaluate.alreadyRunning,
					);
				} catch (error) {
					log(errorText(error));
					throw error;
				}
				const outcome = await execute(options, log, control);
				await recordEvaluateOutcome(outcome, control, log);
			} catch (error) {
				await recordEvaluateFailure(options, errorText(error), log);
				throw error;
			} finally {
				busy = false;
				release?.();
			}
		},
		{
			type: JobType.Evaluate,
			jobs: jobStore(),
			scenario: options.scenario,
			dryRun: options.dryRun === true,
		},
	);
}

type EvaluateOutcome = {
	dry: boolean;
	scored: number;
	scenario: string | null;
};

async function execute(
	options: EvaluateOptions,
	log: Log,
	control: JobControl,
): Promise<EvaluateOutcome> {
	const settings = await activateSettings();
	const batchSize = options.batchSize ?? settings.document.evaluation.batchSize;
	if (!Number.isInteger(batchSize) || batchSize < 1) {
		log(messages.evaluate.batchSizeInvalid);
		throw new Error(messages.evaluate.batchSizeInvalid);
	}
	const dryRun = options.dryRun === true || config.evalDryRun;
	const force = options.force === true;
	log("");
	log(messages.evaluate.batchSize(batchSize));
	if (dryRun) {
		log(messages.evaluate.dryRun);
	}
	const judge = await prepareJudge(dryRun, log, {
		provider: options.provider,
		model: options.model,
	});
	const allowedKeys = await selectedModelKeys(options.models);
	const scenarios = await selectScenarios(options, log);
	const scenarioId =
		options.scenario ??
		(options.scenarios?.length === 1 ? options.scenarios[0] : null);
	if (scenarios.length === 0) {
		log(messages.evaluate.noScenarios);
		return { dry: dryRun, scored: 0, scenario: scenarioId };
	}
	log(messages.evaluate.scenariosToProcess(scenarios.length));
	let prepared = false;
	let scored = 0;
	try {
		if (!dryRun) {
			prepared = true;
			await judge.prepare();
		}
		for (let index = 0; index < scenarios.length; index += 1) {
			const scenario = scenarios[index];
			if (!scenario || control.aborted()) {
				break;
			}
			control.progress({
				scenario: scenario.id,
				unit: index + 1,
				total: scenarios.length,
				label: scenario.id,
			});
			log(messages.evaluate.scenarioHeader(scenario.id), "running");
			try {
				const step = await evaluateScenario(
					scenario,
					judge,
					batchSize,
					force,
					dryRun,
					allowedKeys,
					control,
					log,
				);
				scored += step.scored;
				if (step.stop) {
					break;
				}
			} catch (error) {
				log(messages.evaluate.scenarioError(errorText(error)));
			}
		}
		if (control.aborted()) {
			log(messages.evaluate.cancelled);
		} else {
			log(messages.evaluate.done);
		}
	} finally {
		if (prepared) {
			await judge.release();
		}
	}
	const stats = judge.usage();
	if (stats && stats.requests > 0) {
		log(messages.evaluate.apiUsage);
		log(messages.evaluate.usageRequests(stats.requests));
		log(messages.evaluate.usagePromptTokens(grouped(stats.prompt_tokens)));
		log(
			messages.evaluate.usageCompletionTokens(grouped(stats.completion_tokens)),
		);
		log(messages.evaluate.usageTotalTokens(grouped(stats.total_tokens)));
	}
	return { dry: dryRun, scored, scenario: scenarioId };
}

async function evaluateScenario(
	scenario: { id: string; directory: string },
	judge: Judge,
	batchSize: number,
	force: boolean,
	dryRun: boolean,
	allowedKeys: readonly string[],
	control: JobControl,
	log: Log,
): Promise<{ stop: boolean; scored: number }> {
	const directory = scenario.directory;
	if (control.aborted()) {
		return { stop: true, scored: 0 };
	}
	if (force && !dryRun) {
		await deleteEvaluation(scenario.id, judge.provider, judge.model);
	}
	const resultFiles = await collectResultFiles(directory, allowedKeys);
	if (resultFiles.length === 0) {
		log(messages.evaluate.noResultFiles(directory));
		return { stop: false, scored: 0 };
	}

	const orderedKeys = resultFiles.map((file) => file.key);
	const presentKeys = new Set(orderedKeys);
	const tpsMap = await readTpsMap(directory);
	const safeName = safeModelName(judge.model);
	const conversationName = `evaluation-${safeName}.json`;
	const coveredList = force
		? []
		: await storage.coveredKeys(directory, orderedKeys, {
				model: judge.model,
				provider: judge.provider,
			});
	const covered = new Set(coveredList);
	const fresh = force || covered.size === 0;
	const conversation = fresh
		? null
		: await storage.readJson(directory, conversationName, {
				model: judge.model,
				provider: judge.provider,
			});
	const history = fresh ? [] : loadMessages(conversation);
	const ledger = createUsageLedger(
		fresh ? null : storedUsage(conversation),
		judge,
	);
	let document = fresh
		? blankResults(scenario.id, judge.model)
		: readyDocument(
				loadResultsDocument(
					await storage.readJson(directory, "results.json", {
						model: judge.model,
						provider: judge.provider,
					}),
					scenario.id,
					judge.model,
				),
				scenario.id,
				judge.model,
				covered,
				tpsMap,
			);
	document = {
		...document,
		provider: judge.provider,
		models: document.models.filter((model) => covered.has(model.key)),
	};
	const missing = orderedKeys.filter((key) => !covered.has(key));
	if (missing.length === 0 && !force) {
		log(messages.evaluate.alreadyEvaluated(orderedKeys.length));
		if (!dryRun) {
			await publish(
				directory,
				document,
				history,
				judge.model,
				judge.provider,
				safeName,
				orderedKeys,
				ledger.consume(),
				log,
			);
		}
		return { stop: control.aborted(), scored: 0 };
	}

	log(messages.evaluate.evaluating(missing.length, batchSize));
	// Files change only after a batch succeeds, including a --force run.
	const instructions = await storage.readInstructions();
	const totalBatches = Math.ceil(missing.length / batchSize);
	let scored = 0;
	for (let index = 0; index < missing.length; index += batchSize) {
		if (control.aborted()) {
			return { stop: true, scored };
		}
		const batchNumber = Math.floor(index / batchSize) + 1;
		const batchKeys = missing.slice(index, index + batchSize);
		log(
			messages.evaluate.batch(batchNumber, totalBatches, batchKeys.join(", ")),
		);
		if (dryRun) {
			log(messages.evaluate.dryRunWouldSend(batchKeys.length));
			continue;
		}
		const transcripts = await readTranscripts(
			directory,
			resultFiles,
			batchKeys,
		);
		const userMessage = buildBatchMessage(
			instructions,
			document,
			batchKeys,
			transcripts,
		);
		log(messages.evaluate.sendingBatch(batchNumber));
		const exchange = await requestEvaluation(
			judge,
			userMessage,
			document,
			batchKeys,
			presentKeys,
			tpsMap,
			log,
		);
		document = exchange.document;
		history.push(...exchange.messages);
		await publish(
			directory,
			document,
			history,
			judge.model,
			judge.provider,
			safeName,
			orderedKeys,
			ledger.consume(),
			log,
		);
		scored += batchKeys.length;
		log(messages.evaluate.batchComplete(batchNumber));
	}
	if (dryRun) {
		log(messages.evaluate.dryRunSkipFiles);
	}
	return { stop: control.aborted(), scored };
}

function evaluateIsDry(options: EvaluateOptions): boolean {
	return options.dryRun === true || config.evalDryRun;
}

async function recordEvaluateOutcome(
	outcome: EvaluateOutcome,
	control: JobControl,
	log: Log,
): Promise<void> {
	if (outcome.dry) {
		return;
	}
	if (control.aborted()) {
		await recordNotification(
			{
				level: "warn",
				title: messages.notifications.evaluationInterrupted,
				source: "evaluate",
				body: notificationDetail(
					outcome.scenario,
					messages.notifications.stoppedAfterScores(outcome.scored),
				),
			},
			log,
		);
		return;
	}
	await recordNotification(
		{
			level: "success",
			title: messages.notifications.evaluationCompleted,
			source: "evaluate",
			body: notificationDetail(
				outcome.scenario,
				messages.notifications.modelsScored(outcome.scored),
			),
		},
		log,
	);
}

async function recordEvaluateFailure(
	options: EvaluateOptions,
	reason: string,
	log: Log,
): Promise<void> {
	if (evaluateIsDry(options)) {
		return;
	}
	await recordNotification(
		{
			level: "error",
			title: messages.notifications.evaluationFailed,
			source: "evaluate",
			body: notificationDetail(options.scenario ?? null, reason),
		},
		log,
	);
}

async function requestEvaluation(
	judge: Judge,
	userContent: string,
	document: ResultsDocument,
	batchKeys: readonly string[],
	allowedKeys: ReadonlySet<string>,
	tpsMap: ReadonlyMap<string, unknown>,
	log: Log,
): Promise<{ document: ResultsDocument; messages: ChatMessage[] }> {
	const conversation: ChatMessage[] = [{ role: "user", content: userContent }];
	let lastProblem = "the reply could not be saved";
	for (const attempt of [1, 2]) {
		let reply = "";
		try {
			reply = await judge.generate(conversation);
		} catch (error) {
			lastProblem = errorText(error);
			log(messages.evaluate.requestFailed(lastProblem));
			if (attempt === 2) {
				throw new Error(lastProblem);
			}
			continue;
		}
		conversation.push({ role: "assistant", content: reply });
		try {
			const parsed = parseEvaluation(reply);
			const outcome = mergeResults(
				document,
				parsed,
				batchKeys,
				allowedKeys,
				tpsMap,
			);
			for (const problem of outcome.kept) {
				log(messages.evaluate.keptPrevious(problem));
			}
			if (!outcome.document) {
				throw new ScoreError(outcome.error ?? lastProblem);
			}
			return { document: outcome.document, messages: conversation };
		} catch (error) {
			if (!(error instanceof ScoreError)) {
				throw error;
			}
			lastProblem = error.message;
			log(messages.evaluate.replyUnusable(lastProblem));
			if (attempt === 2) {
				throw new Error(lastProblem);
			}
			conversation.push({
				role: "user",
				content: repairMessage(lastProblem, batchKeys),
			});
		}
	}
	throw new Error(lastProblem);
}

async function publish(
	directory: string,
	document: ResultsDocument,
	conversation: readonly ChatMessage[],
	modelName: string,
	provider: string,
	safeName: string,
	orderedKeys: readonly string[],
	usage: UsageCounts | null,
	log: Log,
): Promise<void> {
	const stored = new Set(document.models.map((model) => model.key));
	const missing = orderedKeys.filter((key) => !stored.has(key));
	const evaluated = orderedKeys.filter((key) => stored.has(key));
	const jsonName = `evaluation-${safeName}.json`;
	const markdownName = `evaluation-${safeName}.md`;
	const record = conversationRecord(
		modelName,
		provider,
		evaluated,
		missing.length === 0,
		usage,
		conversation,
	);
	const index = evaluationIndex(
		await storage.listEvaluationJson(directory),
		jsonName,
		safeName,
		Date.now() / 1000,
	);
	const files = [
		{ name: "results.json", content: `${pythonJson(document)}\n` },
		{ name: "results.md", content: resultsMarkdown(document) },
		{ name: jsonName, content: `${pythonJson(record)}\n` },
		{ name: markdownName, content: conversationMarkdown(conversation) },
		{ name: "evaluation.json", content: `${pythonJson(index)}\n` },
		{
			name: "test.md",
			content: withEvaluationStatus(
				await storage.readText(directory, "test.md"),
				evaluated.length,
				orderedKeys.length,
				missing,
			),
		},
	];
	try {
		await storage.saveFiles(directory, files);
	} catch (error) {
		throw new Error(messages.evaluate.saveFailed(errorText(error)));
	}
	log(
		messages.evaluate.wroteResults(
			`results.md, results.json, ${jsonName}, and ${markdownName}`,
		),
	);
	log(messages.evaluate.updatedEvaluationStatus);
}

async function selectScenarios(
	options: EvaluateOptions,
	log: Log,
): Promise<{ id: string; directory: string }[]> {
	const targets = options.scenarios?.length
		? options.scenarios
		: options.scenario
			? [options.scenario]
			: null;
	if (!targets) {
		return storage.listScenarios();
	}
	const found: { id: string; directory: string }[] = [];
	for (const target of targets) {
		const item = await storage.findScenario(target);
		if (!item) {
			log(messages.evaluate.scenarioNotFound(target));
			continue;
		}
		if (await scenarioMarkedForDeletion(item.id)) {
			log(messages.scenarios.skippedDeleted(item.id));
			continue;
		}
		found.push(item);
	}
	return found;
}

async function selectedModelKeys(
	selected: readonly string[] | undefined,
): Promise<string[]> {
	const active = await loadModelDocuments("active");
	const keys: string[] = [];
	const seen = new Set<string>();
	const wanted = new Set<string>();
	if (selected) {
		for (const value of selected) {
			const key = value.trim();
			if (key) {
				wanted.add(key);
			}
		}
		if (wanted.size === 0) {
			throw new Error(messages.run.modelOptionMissing);
		}
	}
	for (const model of active) {
		const key = model.key;
		if (!key || seen.has(key)) {
			continue;
		}
		if (selected && !wanted.has(key)) {
			continue;
		}
		seen.add(key);
		keys.push(key);
	}
	if (selected) {
		for (const key of wanted) {
			if (!seen.has(key)) {
				throw new Error(messages.run.modelNotFound(key));
			}
		}
	}
	return keys;
}

async function collectResultFiles(
	directory: string,
	modelKeys: readonly string[],
): Promise<{ key: string; name: string }[]> {
	const found: { key: string; name: string }[] = [];
	for (const key of modelKeys) {
		const name = `${safeFilename(key)}.md`;
		if (await storage.exists(directory, name)) {
			found.push({ key, name });
		}
	}
	return found;
}

async function readTranscripts(
	directory: string,
	files: readonly { key: string; name: string }[],
	batchKeys: readonly string[],
): Promise<Map<string, string>> {
	const names = new Map(files.map((file) => [file.key, file.name]));
	const transcripts = new Map<string, string>();
	for (const key of batchKeys) {
		const name = names.get(key);
		if (!name) {
			throw new Error(messages.files.missing(key));
		}
		const text = await storage.readText(directory, name);
		if (text === null) {
			throw new Error(messages.files.missing(name));
		}
		transcripts.set(key, text);
	}
	return transcripts;
}

async function readTpsMap(directory: string): Promise<Map<string, unknown>> {
	const stats = await storage.readJson(directory, "stats.json");
	const found = new Map<string, unknown>();
	if (!isRecord(stats)) {
		return found;
	}
	for (const record of keyedRecords(stats.models)) {
		const key = record.key;
		if (typeof key === "string" && key) {
			found.set(key, record.avg_tps);
		}
	}
	return found;
}

function readyDocument(
	document: ResultsDocument,
	scenarioId: string,
	judgeModel: string,
	allowedKeys: ReadonlySet<string>,
	tpsMap: ReadonlyMap<string, unknown>,
): ResultsDocument {
	const models = sortModels(
		document.models
			.filter((model) => allowedKeys.has(model.key))
			.map((model) => {
				const next = orderedModel(model);
				next.avg_tps = scriptTps(model.key, tpsMap, model.avg_tps);
				return orderedModel(next);
			}),
	);
	return {
		...document,
		scenario: scenarioId,
		judge_model: judgeModel,
		models,
	};
}

function storedUsage(data: unknown): UsageCounts | null {
	if (!isRecord(data) || !("usage" in data)) {
		return null;
	}
	return usageCounts(data.usage);
}

function conversationRecord(
	modelName: string,
	provider: string,
	evaluatedKeys: readonly string[],
	finalComplete: boolean,
	usage: UsageCounts | null,
	history: readonly ChatMessage[],
): Record<string, unknown> {
	const record: Record<string, unknown> = {
		model: modelName,
		provider,
		evaluated_keys: [...evaluatedKeys],
		final_complete: finalComplete,
	};
	if (usage) {
		record.usage = usage;
	}
	record.messages = history.map((message) => ({
		role: message.role,
		content: message.content,
	}));
	return record;
}

function evaluationIndex(
	existing: readonly EvaluationJsonInfo[],
	fileName: string,
	modelName: string,
	updated: number,
): { evaluations: { model: string; file: string; updated: number }[] } {
	const entries = existing.filter((entry) => entry.name !== fileName);
	entries.push({ name: fileName, model: modelName, updated });
	entries.sort((left, right) => compareText(left.name, right.name));
	return {
		evaluations: entries.map((entry) => ({
			model: entry.model,
			file: entry.name,
			updated: entry.updated,
		})),
	};
}

function safeModelName(modelName: string): string {
	return modelName.replaceAll("/", "-").replaceAll(" ", "-");
}

function grouped(value: number): string {
	return Math.trunc(value).toLocaleString("en-US");
}

function compareText(left: string, right: string): number {
	if (left < right) {
		return -1;
	}
	if (left > right) {
		return 1;
	}
	return 0;
}
