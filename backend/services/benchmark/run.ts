import { readInferenceOverride } from "../../db/inferenceOverrides.js";
import {
	markedScenarioIds,
	scenarioMarkedForDeletion,
} from "../../db/scenarioDeletion.js";
import { helperStore, jobStore, runStore } from "../../db/store.js";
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
import { resolveSummaryModel } from "../settings/modelList.js";
import { activateSettings } from "../settings/runtime.js";
import { errorText } from "../utils.js";
import { answerQuestions } from "./answers.js";
import {
	contextLengthFrom,
	formatContext,
	formatDuration,
	isoTimestamp,
	round1,
} from "./format.js";
import { requestRunSummary, speedBrief } from "./helper.js";
import { pythonJson } from "./jsonText.js";
import {
	fetchLoadedInstanceIds,
	loadModel,
	unloadInstance,
} from "./lmStudio.js";
import { resolveSystemPrompt } from "./prompt.js";
import { hardwareRecord, ramUsedGb, spilledToRam } from "./ram.js";
import {
	isRecord,
	keyedRecords,
	type LooseRecord,
	upsertRecord,
} from "./records.js";
import { aggregateRootModels, withoutMarkedScenarios } from "./statsView.js";
import {
	appendEvaluationSection,
	evaluationSection,
	mergeStats,
	modelStatRecord,
	resultsPlaceholder,
	rootStatsMarkdown,
	statsMarkdown,
	testMarkdown,
	transcriptMarkdown,
	transcriptRecord,
} from "./transcriptView.js";
import type {
	RamUpdate,
	RunOptions,
	ScenarioEntry,
	ScenarioWork,
	UnitFile,
} from "./types.js";
import { normalizeScenarioId, pickScenarios } from "./work.js";

export type { RunOptions };

type Log = JobLog;

const freshContext = Symbol("fresh-context");

const storage = runStore();
const helpers = helperStore();

let busy = false;

export function cancel(handle: JobHandle): void {
	cancelJob(handle);
}

export function run(options: RunOptions = {}): JobHandle {
	const scenario = jobScenario(options);
	return startJob(
		async (log, control) => {
			if (busy) {
				log(messages.run.alreadyRunning);
				if (options.dryRun !== true) {
					await recordNotification(
						{
							level: "error",
							title: messages.notifications.benchmarkFailed,
							source: "benchmark",
							body: messages.run.alreadyRunning,
						},
						log,
					);
				}
				throw new Error(messages.run.alreadyRunning);
			}
			busy = true;
			let release: (() => void) | undefined;
			try {
				try {
					release = acquireWorkflowLock(
						"benchmark",
						messages.run.alreadyRunning,
					);
				} catch (error) {
					log(errorText(error));
					throw error;
				}
				const outcome = await execute(options, log, control);
				await recordBenchmarkOutcome(outcome, control, log);
			} catch (error) {
				if (options.dryRun !== true) {
					await recordNotification(
						{
							level: "error",
							title: messages.notifications.benchmarkFailed,
							source: "benchmark",
							body: notificationDetail(scenario ?? null, errorText(error)),
						},
						log,
					);
				}
				throw error;
			} finally {
				busy = false;
				release?.();
			}
		},
		{
			type: JobType.Benchmark,
			jobs: jobStore(),
			scenario,
			dryRun: options.dryRun === true,
		},
	);
}

type BenchmarkOutcome = {
	dry: boolean;
	saved: number;
	scenario: string | null;
};

async function execute(
	options: RunOptions,
	log: Log,
	control: JobControl,
): Promise<BenchmarkOutcome> {
	const started = Date.now();
	const dryRun = options.dryRun === true;
	const action = options.action === "update" ? "update" : "run";
	const settings = await activateSettings();
	const defaultContextLength = settings.document.benchmark.defaultContextLength;

	const scenarioIds = requestedScenarioIds(options);
	const modelKeys = requestedModelKeys(options);
	const loadedModels = keyedRecords(
		await readRequired(log, () => storage.loadActiveModels()),
	);
	const models = selectModels(loadedModels, modelKeys, log);
	const scenarios = await readScenarioEntries(log);
	const selected = selectScenarios(scenarios, scenarioIds, log);
	const planned: {
		model: LooseRecord;
		modelKey: string;
		work: ScenarioWork[];
	}[] = [];
	for (const model of models) {
		const modelKey = typeof model.key === "string" ? model.key : "";
		if (!modelKey) {
			continue;
		}
		const work = await planWork(
			modelKey,
			selected,
			action,
			defaultContextLength,
		);
		if (work.length > 0) {
			planned.push({ model, modelKey, work });
		}
	}
	if (planned.length === 0) {
		log(messages.run.nothingToAsk);
		return {
			dry: dryRun,
			saved: 0,
			scenario: jobScenario(options) ?? null,
		};
	}
	log(messages.run.modelsAvailable(models.length));
	log(messages.run.scenarioCount(selected.length));
	const baseRam = ramUsedGb();
	if (baseRam) {
		log(messages.run.baseRam(round1(baseRam).toFixed(1)));
	}

	if (dryRun) {
		log(messages.run.dryRun);
	} else {
		await writePreparation(models, selected, baseRam, log);
	}

	const touched = new Set<string>();
	let saved = 0;
	const ramUpdates = new Map<string, RamUpdate>();
	let modelIsLoaded = false;
	try {
		for (const plannedModel of planned) {
			if (control.aborted()) {
				break;
			}
			const { model, modelKey, work } = plannedModel;
			if (work.length === 0) {
				continue;
			}
			log(messages.run.modelHeader(modelKey, work.length));
			if (dryRun) {
				for (let index = 0; index < work.length; index += 1) {
					const item = work[index];
					if (!item || control.aborted()) {
						break;
					}
					control.progress({
						model: modelKey,
						scenario: item.name,
						unit: index + 1,
						total: work.length,
						label: `${modelKey} / ${item.name}`,
					});
					const label = item.context ? formatContext(item.context) : "LMS";
					log(messages.run.wouldRun(item.name, label));
				}
				if (control.aborted()) {
					break;
				}
				continue;
			}

			let currentContext: number | null | typeof freshContext = freshContext;
			let peak = baseRam;
			const scenarioStats: LooseRecord[] = [];
			for (let index = 0; index < work.length; index += 1) {
				const item = work[index];
				if (!item || control.aborted()) {
					break;
				}
				control.progress({
					model: modelKey,
					scenario: item.name,
					unit: index + 1,
					total: work.length,
					label: `${modelKey} / ${item.name}`,
				});
				log(messages.run.running(item.name), "running");
				if (item.context !== currentContext) {
					await unloadModels(log);
					modelIsLoaded = false;
					try {
						await loadModel(modelKey, item.inference);
						modelIsLoaded = true;
						currentContext = item.context;
					} catch (error) {
						log(messages.run.loadFailed(modelKey, errorText(error)));
						log(messages.run.leftUnchanged);
						continue;
					}
				}
				const contextLength = item.context;
				log(
					messages.run.context(
						contextLength ? formatContext(contextLength) : "LMS",
					),
				);
				// answerQuestions is the replaceable per-question loop.
				const outcome = await answerQuestions(
					modelKey,
					item.questions,
					item.systemPrompt,
					item.inference,
					contextLength,
					peak,
				);
				peak = outcome.peakRamGb;
				if (!outcome.ok) {
					log(
						messages.run.questionError(
							modelKey,
							item.name,
							outcome.error ?? "",
						),
					);
					log(messages.run.leftUnchanged);
					continue;
				}
				const fileName = `${safeFilename(modelKey)}.md`;
				await saveUnit(
					model,
					modelKey,
					item,
					outcome,
					contextLength,
					fileName,
					log,
				);
				log(messages.run.wroteTranscript(fileName));
				touched.add(item.name);
				saved += 1;
				const contextLabel = contextLength
					? formatContext(contextLength)
					: "LMS";
				scenarioStats.push(
					modelStatRecord(
						model,
						modelKey,
						contextLabel,
						contextLength,
						outcome.avgTps,
						outcome.totalSeconds,
						outcome.questionTimes,
						item.name,
						fileName,
					),
				);
			}
			await unloadModels(log);
			modelIsLoaded = false;
			if (scenarioStats.length > 0) {
				ramUpdates.set(modelKey, {
					used_ram: spilledToRam(baseRam, peak),
					peak_ram_gb: peak ? round1(peak) : null,
				});
			}
		}

		const elapsed = (Date.now() - started) / 1000;
		if (!dryRun && touched.size > 0) {
			await saveRoot(elapsed, ramUpdates, log);
			log(messages.run.updatedRootStats());
		}
		if (!control.aborted()) {
			if (!dryRun && touched.size > 0) {
				const summaryModel = await resolveSummaryModel();
				if (summaryModel) {
					await writeHelpers([...touched].sort(), summaryModel, log);
				}
			}
			log(messages.run.done(formatDuration(elapsed)));
		}
	} finally {
		if (modelIsLoaded) {
			await unloadModels(log);
		}
	}
	if (control.aborted()) {
		log(messages.run.cancelled);
	}
	return {
		dry: dryRun,
		saved,
		scenario: jobScenario(options) ?? null,
	};
}

async function recordBenchmarkOutcome(
	outcome: BenchmarkOutcome,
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
				title: messages.notifications.benchmarkInterrupted,
				source: "benchmark",
				body: notificationDetail(
					outcome.scenario,
					messages.notifications.stoppedAfterResults(outcome.saved),
				),
			},
			log,
		);
		return;
	}
	await recordNotification(
		{
			level: "success",
			title: messages.notifications.benchmarkCompleted,
			source: "benchmark",
			body: notificationDetail(
				outcome.scenario,
				messages.notifications.resultsSaved(outcome.saved),
			),
		},
		log,
	);
}

async function readRequired(
	log: Log,
	load: () => Promise<unknown>,
): Promise<unknown> {
	try {
		return await load();
	} catch (error) {
		log(errorText(error));
		throw error;
	}
}

async function readScenarioEntries(log: Log): Promise<ScenarioEntry[]> {
	try {
		return scenarioEntries(await storage.loadScenarios());
	} catch (error) {
		log(errorText(error));
		throw error;
	}
}

function selectScenarios(
	scenarios: ScenarioEntry[],
	scenarioIds: string[] | null,
	log: Log,
): ScenarioEntry[] {
	if (!scenarioIds) {
		return scenarios;
	}
	const picked = pickScenarios(scenarios, scenarioIds);
	if (picked.missing.length > 0) {
		const target = picked.missing.join(", ");
		log(messages.run.scenarioNotFound(target));
		throw new Error(messages.run.scenarioNotFound(target));
	}
	return picked.selected;
}

function selectModels(
	models: LooseRecord[],
	modelKeys: string[] | null,
	log: Log,
): LooseRecord[] {
	if (!modelKeys) {
		return models;
	}
	const wanted = new Set(modelKeys);
	const selected: LooseRecord[] = [];
	const found = new Set<string>();
	for (const model of models) {
		const key = typeof model.key === "string" ? model.key : "";
		if (!key || !wanted.has(key) || found.has(key)) {
			continue;
		}
		found.add(key);
		selected.push(model);
	}
	if (found.size !== wanted.size) {
		const missing: string[] = [];
		for (const key of wanted) {
			if (!found.has(key)) {
				missing.push(key);
			}
		}
		const target = missing.join(", ");
		log(messages.run.modelNotFound(target));
		throw new Error(messages.run.modelNotFound(target));
	}
	return selected;
}

function requestedScenarioIds(options: RunOptions): string[] | null {
	const ids = listedScenarioIds(options);
	if (!ids) {
		return null;
	}
	if (ids.length === 0) {
		throw new Error(messages.run.scenarioOptionMissing);
	}
	return ids;
}

function requestedModelKeys(options: RunOptions): string[] | null {
	if (!options.models) {
		return null;
	}
	const seen = new Set<string>();
	const keys: string[] = [];
	for (const value of options.models) {
		const key = value.trim();
		if (!key || seen.has(key)) {
			continue;
		}
		seen.add(key);
		keys.push(key);
	}
	if (keys.length === 0) {
		throw new Error(messages.run.modelOptionMissing);
	}
	return keys;
}

function listedScenarioIds(options: RunOptions): string[] | null {
	if (options.scenarios) {
		return normalizeIds(options.scenarios);
	}
	if (typeof options.scenario === "string") {
		return normalizeIds([options.scenario]);
	}
	return null;
}

function normalizeIds(values: readonly string[]): string[] {
	const seen = new Set<string>();
	const ids: string[] = [];
	for (const value of values) {
		const id = normalizeScenarioId(value);
		if (!id || seen.has(id)) {
			continue;
		}
		seen.add(id);
		ids.push(id);
	}
	return ids;
}

function jobScenario(options: RunOptions): string | undefined {
	const ids = listedScenarioIds(options);
	if (ids && ids.length === 1) {
		return ids[0];
	}
	return undefined;
}

async function writePreparation(
	models: LooseRecord[],
	scenarios: ScenarioEntry[],
	baseRam: number | null,
	log: Log,
): Promise<void> {
	try {
		await storage.saveHardware(pythonJson(hardwareRecord(baseRam)));
		const added = await backfillHistoric(models, scenarios);
		if (added > 0) {
			log(messages.run.backfill(added));
		}
	} catch (error) {
		log(messages.run.saveFailed(errorText(error)));
		throw error;
	}
}

async function planWork(
	modelKey: string,
	scenarios: ScenarioEntry[],
	action: "run" | "update",
	defaultContextLength: number,
): Promise<ScenarioWork[]> {
	const work: ScenarioWork[] = [];
	for (const scenario of scenarios) {
		if (await scenarioMarkedForDeletion(scenario.scenario)) {
			continue;
		}
		const item = await toWork(
			scenario.scenario,
			modelKey,
			defaultContextLength,
		);
		if (!item || item.questions.length === 0) {
			continue;
		}
		if (
			action === "run" &&
			(await storage.resultExists(scenario.scenario, modelKey))
		) {
			continue;
		}
		work.push(item);
	}
	work.sort((left, right) => (right.context ?? -1) - (left.context ?? -1));
	return work;
}

async function toWork(
	scenarioId: string,
	modelKey: string,
	defaultContextLength: number,
): Promise<ScenarioWork | null> {
	const inputs = await storage.loadInputs(scenarioId);
	const testInfo = isRecord(inputs.testInfo) ? inputs.testInfo : {};
	if (inputs.questions.length === 0) {
		return null;
	}
	const override = await readInferenceOverride(scenarioId, modelKey);
	const inference = sentInference(
		override?.inference,
		inputs.contextSize ?? null,
		defaultContextLength,
	);
	return {
		name: scenarioId,
		questions: inputs.questions,
		systemPrompt: resolveSystemPrompt(testInfo, {}, inputs.systemText),
		inference,
		context: contextLengthFrom(inference.context_length),
		testInfo,
		scenarioVersion: inputs.scenarioVersion ?? null,
		scenarioSettings: {
			test: inputs.testInfo ?? null,
			system_prompt: inputs.systemText,
			inference,
		},
	};
}

// Only values the user entered on Inference settings. Context is applied below.
const chatOverrideKeys = ["temperature", "top_p", "min_p"] as const;

function sentInference(
	override: Record<string, unknown> | undefined,
	scenarioContext: number | null,
	defaultContextLength: number,
): LooseRecord {
	const inference: LooseRecord = {};
	if (override) {
		for (const key of chatOverrideKeys) {
			const value = override[key];
			if (value === null || value === undefined) {
				continue;
			}
			inference[key] = value;
		}
	}
	const context =
		contextLengthFrom(override?.context_length) ??
		(scenarioContext && scenarioContext > 0 ? scenarioContext : null) ??
		(defaultContextLength > 0 ? defaultContextLength : null);
	if (context !== null) {
		inference.context_length = context;
	}
	return inference;
}

async function saveUnit(
	model: LooseRecord,
	modelKey: string,
	item: ScenarioWork,
	outcome: {
		turns: { user: string; assistant: string; statsLine: string }[];
		avgTps: number;
		totalSeconds: number;
		questionTimes: number[];
	},
	contextLength: number | null,
	fileName: string,
	log: Log,
): Promise<void> {
	try {
		const created = isoTimestamp();
		const contextLabel = contextLength ? formatContext(contextLength) : "LMS";
		const usedInference: LooseRecord = { ...item.inference };
		const stat = modelStatRecord(
			model,
			modelKey,
			contextLabel,
			contextLength,
			outcome.avgTps,
			outcome.totalSeconds,
			outcome.questionTimes,
			item.name,
			fileName,
		);
		const historic = upsertRecord(
			await storage.readHistoricModels(item.name),
			model,
		);
		const stats = mergeStats(
			await storage.readStats(item.name),
			stat,
			item.name,
			created,
		);
		const summary = Array.isArray(stats.models)
			? stats.models.filter(isRecord)
			: [];
		const testMd = appendEvaluationSection(
			testMarkdown(item.testInfo, item.name, created, summary),
			evaluationSection((await storage.readTestMarkdown(item.name)) ?? ""),
		);
		const files: UnitFile[] = [
			{
				name: fileName,
				content: transcriptMarkdown(
					model,
					created,
					contextLabel,
					outcome.turns,
					item.testInfo,
				),
			},
			{
				name: `${safeFilename(modelKey)}.json`,
				content: pythonJson(
					transcriptRecord(
						model,
						item.name,
						item.testInfo,
						created,
						contextLength,
						item.systemPrompt,
						outcome.turns,
						{
							inference: usedInference,
							scenarioVersion: item.scenarioVersion,
							questions: item.questions,
							scenarioSettings: item.scenarioSettings,
						},
					),
				),
			},
			{ name: "models.json", content: pythonJson(historic) },
			{ name: "stats.json", content: pythonJson(stats) },
			{ name: "stats.md", content: statsMarkdown(stats) },
			{ name: "test.md", content: testMd },
		];
		if (!(await storage.resultsMarkdownExists(item.name))) {
			files.push({ name: "results.md", content: resultsPlaceholder });
		}
		await storage.saveFiles(item.name, files);
	} catch (error) {
		log(messages.run.saveFailed(errorText(error)));
		throw error;
	}
}

async function backfillHistoric(
	models: LooseRecord[],
	scenarios: readonly ScenarioEntry[],
): Promise<number> {
	let added = 0;
	for (const scenario of scenarios) {
		if (await scenarioMarkedForDeletion(scenario.scenario)) {
			continue;
		}
		let existing = keyedRecords(
			await storage.readHistoricModels(scenario.scenario),
		);
		const have = new Set<string>();
		for (const record of existing) {
			if (typeof record.key === "string" && record.key) {
				have.add(record.key);
			}
		}
		let changed = false;
		for (const model of models) {
			const key = model.key;
			if (typeof key !== "string" || !key || have.has(key)) {
				continue;
			}
			if (!(await storage.resultExists(scenario.scenario, key))) {
				continue;
			}
			existing = upsertRecord(existing, model);
			have.add(key);
			changed = true;
			added += 1;
		}
		if (changed) {
			await storage.saveHistoricModels(scenario.scenario, pythonJson(existing));
		}
	}
	return added;
}

async function saveRoot(
	elapsed: number,
	ramUpdates: ReadonlyMap<string, RamUpdate>,
	log: Log,
): Promise<void> {
	try {
		const previous = await storage.readRootStats();
		const marked = await markedScenarioIds();
		const previousModels = withoutMarkedScenarios(
			isRecord(previous) ? previous.models : [],
			marked,
		);
		const models = aggregateRootModels(
			previousModels,
			ramUpdates,
			await storage.listScenarioStats(),
		);
		await storage.saveRootStats(
			pythonJson({
				run_time: isoTimestamp(),
				overall_seconds: elapsed,
				models,
			}),
			rootStatsMarkdown(models, elapsed),
		);
	} catch (error) {
		log(messages.run.saveFailed(errorText(error)));
		throw error;
	}
}

async function writeHelpers(
	names: readonly string[],
	summaryModel: string,
	log: Log,
): Promise<void> {
	log(messages.run.generatingHelpers);
	await unloadModels(log);
	for (const name of names) {
		const stats = await storage.readStats(name);
		const models = isRecord(stats) ? stats.models : [];
		const brief = speedBrief(models);
		const summary = brief ? await requestRunSummary(summaryModel, brief) : null;
		if (!summary) {
			log(messages.run.helperSkipped(name));
			continue;
		}
		let infoPath: string | null;
		try {
			infoPath = await helpers.saveScenario(name, {
				helper_summary: summary,
			});
		} catch (error) {
			log(messages.run.saveFailed(errorText(error)));
			throw error;
		}
		if (!infoPath) {
			log(messages.run.helperSkipped(name));
			continue;
		}
		log(messages.run.wroteTranscript(infoPath));
	}
}

async function unloadModels(log: Log): Promise<void> {
	try {
		const ids = await fetchLoadedInstanceIds();
		if (ids.length === 0) {
			log(messages.run.noModelsLoaded);
			return;
		}
		log(messages.run.unloading(ids.length));
		for (const id of ids) {
			try {
				await unloadInstance(id);
				log(messages.run.unloaded(id));
			} catch (error) {
				log(messages.run.unloadInstanceFailed(id, errorText(error)));
			}
		}
	} catch (error) {
		log(messages.run.unloadFailed(errorText(error)));
	}
}

function scenarioEntries(data: unknown): ScenarioEntry[] {
	if (!isScenarioCollection(data)) {
		throw new Error(messages.run.scenariosJsonShape);
	}
	return keyedRecords(data, "scenario").map((record) => ({
		scenario: String(record.scenario),
		ready: Boolean(record.ready),
		mode: typeof record.mode === "string" ? record.mode : "",
	}));
}

function isScenarioCollection(data: unknown): boolean {
	if (Array.isArray(data)) {
		return true;
	}
	if (!isRecord(data)) {
		return false;
	}
	const values = Object.values(data);
	return values.length > 0 && values.every(isRecord);
}
