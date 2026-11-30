import { config } from "../config.js";
import { lmStudioBaseUrl } from "../lmStudioUrl.js";
import { messages } from "../messages.js";
import {
	cancelJob,
	type JobControl,
	type JobHandle,
	startJob,
} from "../process/job.js";
import { acquireWorkflowLock } from "../process/lock.js";
import { safeFilename } from "../scenarios/names.js";
import { execute as executeScenarios } from "../scenarios/run.js";
import { fileHelperInfoStorage } from "../storage/helperInfo.js";
import { fileRunStorage } from "../storage/runFiles.js";
import { errorText } from "../utils.js";
import { answerQuestions } from "./answers.js";
import {
	formatContext,
	formatDuration,
	isoTimestamp,
	resolveContextLength,
	round1,
} from "./format.js";
import { requestRunSummary, speedBrief } from "./helper.js";
import { pythonJson } from "./jsonText.js";
import {
	fetchLoadedInstanceIds,
	loadModel,
	unloadInstance,
	useStudioUrl,
} from "./lmStudio.js";
import {
	inferenceForRun,
	requestedContext,
	resolveSystemPrompt,
} from "./prompt.js";
import { hardwareRecord, ramUsedGb, spilledToRam } from "./ram.js";
import {
	isRecord,
	keyedRecords,
	type LooseRecord,
	upsertRecord,
} from "./records.js";
import { aggregateRootModels } from "./statsView.js";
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
import { filterScenarios, selectWork } from "./work.js";

export type { RunOptions };

type Log = (line: string) => void;

const freshContext = Symbol("fresh-context");

let busy = false;

export function cancel(handle: JobHandle): void {
	cancelJob(handle);
}

export function run(options: RunOptions = {}): JobHandle {
	return startJob(async (log, control) => {
		if (busy) {
			log(messages.run.alreadyRunning);
			throw new Error(messages.run.alreadyRunning);
		}
		busy = true;
		let release: (() => void) | undefined;
		try {
			try {
				release = acquireWorkflowLock("benchmark", messages.run.alreadyRunning);
			} catch (error) {
				log(errorText(error));
				throw error;
			}
			await execute(options, log, control);
		} finally {
			busy = false;
			release?.();
		}
	});
}

async function execute(
	options: RunOptions,
	log: Log,
	control: JobControl,
): Promise<void> {
	const started = Date.now();
	const dryRun = options.dryRun === true;
	const forceMode = options.forceMode ?? config.forceMode;
	useStudioUrl(readStudioUrl(log));

	const models = keyedRecords(
		readRequired(log, () => fileRunStorage.loadActiveModels()),
	);
	const scenarios = readScenarioEntries(log);
	const selected = selectScenarios(scenarios, options.scenario, log);
	log(messages.run.modelsAvailable(models.length));
	log(messages.run.scenarioCount(selected.length));
	log(
		config.useCustomInfer
			? messages.run.customInferenceOn
			: messages.run.customInferenceOff,
	);
	const baseRam = ramUsedGb();
	if (baseRam) {
		log(messages.run.baseRam(round1(baseRam).toFixed(1)));
	}

	if (dryRun) {
		log(messages.run.dryRun);
	} else {
		writePreparation(models, selected, forceMode, baseRam, log);
	}

	const touched = new Set<string>();
	const ramUpdates = new Map<string, RamUpdate>();
	let modelIsLoaded = false;
	try {
		for (const model of models) {
			if (control.aborted()) {
				break;
			}
			const modelKey = typeof model.key === "string" ? model.key : "";
			if (!modelKey) {
				continue;
			}
			const work = planWork(modelKey, selected, forceMode, log);
			if (work.length === 0) {
				continue;
			}
			log(messages.run.modelHeader(modelKey, work.length));
			if (dryRun) {
				for (const item of work) {
					if (control.aborted()) {
						break;
					}
					const label = item.context ? formatContext(item.context) : "LMS";
					log(messages.run.wouldRun(item.name, label));
				}
				if (control.aborted()) {
					break;
				}
				continue;
			}

			let currentContext: number | null | typeof freshContext = freshContext;
			let loadedContext: unknown = null;
			let peak = baseRam;
			const scenarioStats: LooseRecord[] = [];
			for (const item of work) {
				if (control.aborted()) {
					break;
				}
				log(messages.run.running(item.name));
				if (item.context !== currentContext) {
					await unloadModels(log);
					modelIsLoaded = false;
					try {
						const loaded = await loadModel(modelKey, item.inference);
						modelIsLoaded = true;
						loadedContext = loaded.loadedContext;
						currentContext = item.context;
					} catch (error) {
						log(messages.run.loadFailed(modelKey, errorText(error)));
						log(messages.run.leftUnchanged);
						continue;
					}
				}
				const contextLength = resolveContextLength(
					loadedContext,
					item.inference.context_length,
					config.defaultContextLength,
				);
				log(messages.run.context(formatContext(contextLength)));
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
				saveUnit(model, modelKey, item, outcome, contextLength, fileName, log);
				log(messages.run.wroteTranscript(fileName));
				touched.add(item.name);
				scenarioStats.push(
					modelStatRecord(
						model,
						modelKey,
						formatContext(contextLength),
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
			saveRoot(elapsed, ramUpdates, log);
			log(
				messages.run.updatedRootStats(
					config.paths.rootStatsJson,
					config.paths.rootStatsMd,
				),
			);
		}
		if (!control.aborted()) {
			if (!dryRun && touched.size > 0 && config.helperModel) {
				await writeHelpers([...touched].sort(), log);
			}
			if (!dryRun) {
				await refreshScenarios(log);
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
}

function readStudioUrl(log: Log): string {
	try {
		return lmStudioBaseUrl();
	} catch (error) {
		log(errorText(error));
		throw error;
	}
}

function readRequired(log: Log, load: () => unknown): unknown {
	try {
		return load();
	} catch (error) {
		log(errorText(error));
		throw error;
	}
}

function readScenarioEntries(log: Log): ScenarioEntry[] {
	try {
		return scenarioEntries(fileRunStorage.loadScenarios());
	} catch (error) {
		log(errorText(error));
		throw error;
	}
}

function selectScenarios(
	scenarios: ScenarioEntry[],
	scenarioId: string | undefined,
	log: Log,
): ScenarioEntry[] {
	if (!scenarioId) {
		return scenarios;
	}
	const selected = filterScenarios(scenarios, scenarioId);
	if (!selected) {
		log(messages.run.scenarioNotFound(scenarioId));
		throw new Error(messages.run.scenarioNotFound(scenarioId));
	}
	return selected;
}

function writePreparation(
	models: LooseRecord[],
	scenarios: ScenarioEntry[],
	forceMode: string | null,
	baseRam: number | null,
	log: Log,
): void {
	try {
		fileRunStorage.saveHardware(pythonJson(hardwareRecord(baseRam)));
		const added = backfillHistoric(models, scenarios, forceMode);
		if (added > 0) {
			log(messages.run.backfill(added));
		}
	} catch (error) {
		log(messages.run.saveFailed(errorText(error)));
		throw error;
	}
}

function planWork(
	modelKey: string,
	scenarios: ScenarioEntry[],
	forceMode: string | null,
	log: Log,
): ScenarioWork[] {
	return selectWork(
		scenarios,
		forceMode,
		config.defaultMode,
		(scenarioId) => {
			try {
				return fileRunStorage.resultExists(scenarioId, modelKey);
			} catch {
				return false;
			}
		},
		(scenarioId) => {
			try {
				return toWork(scenarioId);
			} catch (error) {
				log(errorText(error));
				return null;
			}
		},
	);
}

function toWork(scenarioId: string): ScenarioWork | null {
	const inputs = fileRunStorage.loadInputs(scenarioId);
	const testInfo = isRecord(inputs.testInfo) ? inputs.testInfo : {};
	const inference = inferenceForRun(config.useCustomInfer, inputs.inference);
	if (inputs.questions.length === 0) {
		return null;
	}
	return {
		name: scenarioId,
		questions: inputs.questions,
		systemPrompt: resolveSystemPrompt(testInfo, inference, inputs.systemText),
		inference,
		context: requestedContext(inference),
		testInfo,
	};
}

function saveUnit(
	model: LooseRecord,
	modelKey: string,
	item: ScenarioWork,
	outcome: {
		turns: { user: string; assistant: string; statsLine: string }[];
		avgTps: number;
		totalSeconds: number;
		questionTimes: number[];
	},
	contextLength: number,
	fileName: string,
	log: Log,
): void {
	try {
		const created = isoTimestamp();
		const contextLabel = formatContext(contextLength);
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
			fileRunStorage.readHistoricModels(item.name),
			model,
		);
		const stats = mergeStats(
			fileRunStorage.readStats(item.name),
			stat,
			item.name,
			created,
		);
		const summary = Array.isArray(stats.models)
			? stats.models.filter(isRecord)
			: [];
		const testMd = appendEvaluationSection(
			testMarkdown(item.testInfo, item.name, created, summary),
			evaluationSection(fileRunStorage.readTestMarkdown(item.name) ?? ""),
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
					),
				),
			},
			{ name: "models.json", content: pythonJson(historic) },
			{ name: "stats.json", content: pythonJson(stats) },
			{ name: "stats.md", content: statsMarkdown(stats) },
			{ name: "test.md", content: testMd },
		];
		if (!fileRunStorage.resultsMarkdownExists(item.name)) {
			files.push({ name: "results.md", content: resultsPlaceholder });
		}
		fileRunStorage.saveFiles(item.name, files);
	} catch (error) {
		log(messages.run.saveFailed(errorText(error)));
		throw error;
	}
}

function backfillHistoric(
	models: LooseRecord[],
	scenarios: readonly ScenarioEntry[],
	forceMode: string | null,
): number {
	let added = 0;
	for (const scenario of scenarios) {
		const mode = forceMode || scenario.mode || config.defaultMode;
		if (mode === "none" || !scenario.ready) {
			continue;
		}
		let existing = keyedRecords(
			fileRunStorage.readHistoricModels(scenario.scenario),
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
			if (!fileRunStorage.resultExists(scenario.scenario, key)) {
				continue;
			}
			existing = upsertRecord(existing, model);
			have.add(key);
			changed = true;
			added += 1;
		}
		if (changed) {
			fileRunStorage.saveHistoricModels(
				scenario.scenario,
				pythonJson(existing),
			);
		}
	}
	return added;
}

function saveRoot(
	elapsed: number,
	ramUpdates: ReadonlyMap<string, RamUpdate>,
	log: Log,
): void {
	try {
		const previous = fileRunStorage.readRootStats();
		const previousModels = isRecord(previous) ? previous.models : [];
		const models = aggregateRootModels(
			previousModels,
			ramUpdates,
			fileRunStorage.listScenarioStats(),
		);
		fileRunStorage.saveRootStats(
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

async function writeHelpers(names: readonly string[], log: Log): Promise<void> {
	log(messages.run.generatingHelpers);
	await unloadModels(log);
	for (const name of names) {
		const stats = fileRunStorage.readStats(name);
		const models = isRecord(stats) ? stats.models : [];
		const brief = speedBrief(models);
		const summary = brief ? await requestRunSummary(brief) : null;
		if (!summary) {
			log(messages.run.helperSkipped(name));
			continue;
		}
		let infoPath: string | null;
		try {
			infoPath = fileHelperInfoStorage.saveScenario(name, {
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

async function refreshScenarios(log: Log): Promise<void> {
	log(messages.run.updatingScenarioStatus);
	try {
		await executeScenarios({}, log);
	} catch (error) {
		log(messages.run.scenariosRefreshFailed(errorText(error)));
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
