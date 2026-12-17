/**
 * MongoDB results, stats, and hardware.
 *
 * A unit is stored only after the transcript is complete. The previous
 * result for that scenario and model is removed, then the new result is
 * inserted. A failed unit never reaches this write, so the previous result
 * stays. The document stores the model snapshot and the inference settings
 * that were sent. Stats keep dated copies. A missing document is missing.
 */

import { MetaName } from "../../shared/types/meta.js";
import { isRecord as isLooseRecord } from "../services/benchmark/records.js";
import {
	appendEvaluationSection,
	evaluationSection,
	testMarkdown,
} from "../services/benchmark/transcriptView.js";
import type { ScenarioStatsFile } from "../services/benchmark/types.js";
import { messages } from "../services/messages.js";
import { profilesWithParamsNumber } from "../services/models/profileRecord.js";
import type { RunStorage } from "../services/storage/runFiles.js";
import { clearModelCoverage } from "./associated.js";
import { getDb } from "./connection.js";
import {
	findNewest,
	pickNewestBy,
	replaceNewest,
	updateNewest,
} from "./current.js";
import { insertNewDocument, replaceNamed } from "./documentId.js";
import { isRecord, parseJson, withoutInternal } from "./documents.js";
import { storedContextSize } from "./inferenceOverrides.js";
import { hasModelDocuments, loadModelDocuments } from "./modelsStorage.js";
import { liveFilter, markedScenarioIds } from "./scenarioDeletion.js";
import { readScenarioCatalog } from "./scenarioStorage.js";
import { collections } from "./setup-indexes.js";
import {
	assertScenarioCapture,
	inferenceUsed,
	modelSnapshot,
	scenarioLabels,
	scenarioVersionFrom,
	stringList,
} from "./snapshot.js";

const reservedJson = new Set([
	"models.json",
	"stats.json",
	"results.json",
	"evaluation.json",
]);

export async function readHistoricForScenario(
	scenarioId: string,
): Promise<unknown> {
	const db = await getDb();
	const results = await db
		.collection(collections.results)
		.find(liveFilter({ scenario: scenarioId }), {
			projection: {
				key: 1,
				display_name: 1,
				model: 1,
				created: 1,
				finished_ms: 1,
				last_run: 1,
				run_time: 1,
				updated: 1,
				source: 1,
			},
		})
		.toArray();
	const newestResults = pickNewestBy(results, (result) =>
		typeof result.key === "string" ? result.key : "",
	);
	const scenario = await findNewest(
		db.collection(collections.scenarios),
		liveFilter({ scenario: scenarioId }),
	);
	const byKey = new Map<string, Record<string, unknown>>();
	if (Array.isArray(scenario?.historic_models)) {
		for (const item of scenario.historic_models) {
			if (isRecord(item) && typeof item.key === "string" && item.key) {
				byKey.set(item.key, withoutInternal(item));
			}
		}
	}
	for (const result of newestResults) {
		if (typeof result.key !== "string" || !result.key) {
			continue;
		}
		if (isRecord(result.model)) {
			byKey.set(result.key, withoutInternal(result.model));
			continue;
		}
		if (!byKey.has(result.key)) {
			byKey.set(result.key, {
				key: result.key,
				display_name: result.display_name ?? null,
			});
		}
	}
	if (byKey.size === 0) {
		return null;
	}
	return [...byKey.values()];
}

export async function readStatsForScenario(
	scenarioId: string,
): Promise<unknown> {
	const db = await getDb();
	const document = await findNewest(
		db.collection(collections.stats),
		liveFilter({ scope: "scenario", scenario: scenarioId }),
	);
	return document ? statsBody(document) : null;
}

export const mongoRunStorage: RunStorage = {
	async loadActiveModels() {
		if (!(await hasModelDocuments())) {
			throw new Error(messages.files.missing("the models collection"));
		}
		return loadModelDocuments("active");
	},
	async loadScenarios() {
		const catalog = await readScenarioCatalog();
		if (!catalog) {
			throw new Error(messages.run.scenarioCatalogMissing);
		}
		const marked = await markedScenarioIds();
		return catalog.filter((record) => {
			const id = typeof record.scenario === "string" ? record.scenario : "";
			return id !== "" && !marked.has(id);
		});
	},
	async loadInputs(scenarioId) {
		const db = await getDb();
		const scenario = await findNewest(
			db.collection(collections.scenarios),
			liveFilter({ scenario: scenarioId }),
		);
		if (!scenario) {
			throw new Error(messages.files.missing(scenarioId));
		}
		const questions = stringList(scenario.questions) ?? [];
		const created =
			typeof scenario.created === "string" && scenario.created
				? scenario.created
				: "";
		return {
			questions,
			testInfo: scenario.test ?? null,
			inference: null,
			systemText:
				typeof scenario.system_prompt === "string"
					? scenario.system_prompt
					: null,
			contextSize: storedContextSize({
				context_size: scenario.context_size,
				inference: scenario.inference,
			}),
			scenarioVersion: created ? { scenario: scenarioId, created } : null,
		};
	},
	async resultExists(scenarioId, modelKey) {
		const db = await getDb();
		const document = await db
			.collection(collections.results)
			.findOne(liveFilter({ scenario: scenarioId, key: modelKey }), {
				projection: { _id: 1 },
			});
		return document !== null;
	},
	async readCurrentResult(scenarioId, modelKey) {
		const db = await getDb();
		const document = await findNewest(
			db.collection(collections.results),
			liveFilter({ scenario: scenarioId, key: modelKey }),
		);
		return document ? withoutInternal(document) : null;
	},
	readHistoricModels(scenarioId) {
		return readHistoricForScenario(scenarioId);
	},
	readStats(scenarioId) {
		return readStatsForScenario(scenarioId);
	},
	async readTestMarkdown(scenarioId) {
		const db = await getDb();
		const scenario = await findNewest(
			db.collection(collections.scenarios),
			liveFilter({ scenario: scenarioId }),
		);
		if (!scenario) {
			return null;
		}
		const stats = await readStatsForScenario(scenarioId);
		const body = isRecord(stats) ? stats : {};
		const models = Array.isArray(body.models)
			? body.models.filter(isLooseRecord)
			: [];
		const testInfo = isLooseRecord(scenario.test) ? scenario.test : {};
		const created = typeof body.run_time === "string" ? body.run_time : "";
		const section =
			typeof scenario.evaluation_section === "string"
				? scenario.evaluation_section
				: "";
		return appendEvaluationSection(
			testMarkdown(testInfo, scenarioId, created, models),
			section,
		);
	},
	async resultsMarkdownExists(scenarioId) {
		const db = await getDb();
		const scores = await db
			.collection(collections.scores)
			.findOne(liveFilter({ scenario: scenarioId }), {
				projection: { _id: 1 },
			});
		if (scores) {
			return true;
		}
		const scenario = await findNewest(
			db.collection(collections.scenarios),
			liveFilter({ scenario: scenarioId }),
		);
		return scenario?.results_placeholder === true;
	},
	async saveFiles(scenarioId, files) {
		const transcript = files.find(
			(file) =>
				file.name.endsWith(".json") &&
				!reservedJson.has(file.name) &&
				!file.name.startsWith("evaluation-"),
		);
		if (!transcript) {
			throw new Error("Result record is missing.");
		}
		const transcriptRecord = parseJson(transcript.content);
		if (
			!isRecord(transcriptRecord) ||
			typeof transcriptRecord.key !== "string"
		) {
			throw new Error("Result record must include a model key.");
		}
		const modelsJson = named(files, "models.json");
		const statsJson = named(files, "stats.json");
		const testMd = named(files, "test.md");
		const historic = modelsJson === null ? null : parseJson(modelsJson);
		const stats = statsJson === null ? null : parseJson(statsJson);
		const db = await getDb();
		const scenarios = db.collection(collections.scenarios);
		const scenarioUpdate: Record<string, unknown> = {
			scenario: scenarioId,
			...scenarioLabels(scenarioId),
		};
		if (Array.isArray(historic)) {
			scenarioUpdate.historic_models = profilesWithParamsNumber(historic);
		}
		if (testMd !== null) {
			scenarioUpdate.evaluation_section = evaluationSection(testMd);
		}
		if (files.some((file) => file.name === "results.md")) {
			scenarioUpdate.results_placeholder = true;
		}
		await updateNewest(scenarios, { scenario: scenarioId }, scenarioUpdate);
		if (isRecord(stats)) {
			await replaceNewest(
				db.collection(collections.stats),
				{ scope: "scenario", scenario: scenarioId },
				{
					...withoutInternal(stats),
					scope: "scenario",
					scenario: scenarioId,
				},
			);
		}
		const modelRecord = modelFromList(historic, transcriptRecord.key);
		const created =
			typeof transcriptRecord.created === "string" && transcriptRecord.created
				? transcriptRecord.created
				: new Date().toISOString();
		const scenario = await findNewest(scenarios, { scenario: scenarioId });
		const scenarioRecord = scenario ? withoutInternal(scenario) : null;
		const inference = inferenceUsed(transcriptRecord, scenarioRecord);
		const questions =
			stringList(transcriptRecord.questions) ??
			stringList(scenarioRecord?.questions) ??
			[];
		const scenarioVersion =
			scenarioVersionFrom(transcriptRecord.scenario_version) ??
			scenarioVersionFrom(scenarioRecord);
		const scenarioSettings = isRecord(transcriptRecord.scenario_settings)
			? transcriptRecord.scenario_settings
			: {
					test: scenarioRecord?.test ?? null,
					system_prompt:
						typeof scenarioRecord?.system_prompt === "string"
							? scenarioRecord.system_prompt
							: null,
					inference: scenarioRecord?.inference ?? null,
				};
		assertScenarioCapture(scenarioVersion, questions);
		await db.collection(collections.results).deleteMany({
			scenario: scenarioId,
			key: transcriptRecord.key,
		});
		await insertNewDocument(db.collection(collections.results), {
			...withoutInternal(transcriptRecord),
			scenario: scenarioId,
			key: transcriptRecord.key,
			created,
			model: modelSnapshot(
				transcriptRecord.key,
				transcriptRecord,
				modelRecord,
				inference,
			),
			inference,
			questions,
			scenario_version: scenarioVersion,
			scenario_settings: scenarioSettings,
			file: transcript.name.replace(/\.json$/, ".md"),
			finished_ms: Date.now(),
		});
		await clearModelCoverage(scenarioId, transcriptRecord.key);
	},
	async saveHistoricModels(scenarioId, json) {
		const parsed = parseJson(json);
		if (!Array.isArray(parsed)) {
			throw new Error("Historic models must be a list.");
		}
		const db = await getDb();
		await updateNewest(
			db.collection(collections.scenarios),
			{ scenario: scenarioId },
			{
				scenario: scenarioId,
				historic_models: profilesWithParamsNumber(parsed),
				...scenarioLabels(scenarioId),
			},
		);
	},
	async saveHardware(json) {
		const parsed = parseJson(json);
		if (!isRecord(parsed)) {
			throw new Error("Hardware record must be an object.");
		}
		const db = await getDb();
		await replaceNamed(
			db.collection(collections.meta),
			MetaName.Hardware,
			withoutInternal(parsed),
		);
	},
	async readRootStats() {
		const db = await getDb();
		const document = await findNewest(db.collection(collections.stats), {
			scope: "root",
			scenario: null,
		});
		return document ? statsBody(document) : null;
	},
	async saveRootStats(json, _markdown) {
		const parsed = parseJson(json);
		if (!isRecord(parsed)) {
			throw new Error("Root stats must be an object.");
		}
		const db = await getDb();
		await replaceNewest(
			db.collection(collections.stats),
			{ scope: "root", scenario: null },
			{ ...withoutInternal(parsed), scope: "root", scenario: null },
		);
	},
	async listScenarioStats() {
		const db = await getDb();
		const documents = await db
			.collection(collections.stats)
			.find(liveFilter({ scope: "scenario" }))
			.toArray();
		const newest = pickNewestBy(documents, (document) =>
			typeof document.scenario === "string" ? document.scenario : "",
		);
		const stats: ScenarioStatsFile[] = [];
		for (const document of newest) {
			if (typeof document.scenario !== "string" || !document.scenario) {
				continue;
			}
			stats.push({
				scenario: document.scenario,
				stats: statsBody(document),
			});
		}
		stats.sort((left, right) => compareText(left.scenario, right.scenario));
		return stats;
	},
};

function named(
	files: readonly { name: string; content: string }[],
	name: string,
): string | null {
	return files.find((file) => file.name === name)?.content ?? null;
}

function modelFromList(
	historic: unknown,
	key: string,
): Record<string, unknown> | null {
	if (!Array.isArray(historic)) {
		return null;
	}
	for (const item of historic) {
		if (isRecord(item) && item.key === key) {
			return withoutInternal(item);
		}
	}
	return null;
}

function statsBody(document: Record<string, unknown>): Record<string, unknown> {
	const body = withoutInternal(document);
	delete body.scope;
	return body;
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
