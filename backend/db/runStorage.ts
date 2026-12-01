/**
 * MongoDB results, stats, and hardware.
 *
 * A unit is written only after the service has a complete transcript.
 * The transcript document is replaced last, so a failed unit does not
 * become an existing result. Markdown is rebuilt from the stored JSON.
 *
 * Until step 5, a missing database document is read from the matching
 * result file. New writes do not change those files.
 */

import { isRecord as isLooseRecord } from "../services/benchmark/records.js";
import {
	appendEvaluationSection,
	evaluationSection,
	testMarkdown,
} from "../services/benchmark/transcriptView.js";
import type { ScenarioStatsFile } from "../services/benchmark/types.js";
import { messages } from "../services/messages.js";
import type { RunStorage } from "../services/storage/runFiles.js";
import { fileRunStorage } from "../services/storage/runFiles.js";
import { getDb } from "./connection.js";
import { isRecord, parseJson, withoutInternal } from "./documents.js";
import { hasModelDocuments, loadModelDocuments } from "./modelsStorage.js";
import { readScenarioCatalog } from "./scenarioStorage.js";
import { collections } from "./setup-indexes.js";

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
	const scenario = await db
		.collection(collections.scenarios)
		.findOne({ scenario: scenarioId }, { projection: { historic_models: 1 } });
	if (Array.isArray(scenario?.historic_models)) {
		return scenario.historic_models;
	}
	const results = await db
		.collection(collections.results)
		.find({ scenario: scenarioId })
		.sort({ finished_ms: 1, key: 1 })
		.toArray();
	if (results.length > 0) {
		return results.map((result) =>
			isRecord(result.model)
				? withoutInternal(result.model)
				: { key: result.key, display_name: result.display_name ?? null },
		);
	}
	return fileRunStorage.readHistoricModels(scenarioId);
}

export async function readStatsForScenario(
	scenarioId: string,
): Promise<unknown> {
	const db = await getDb();
	const document = await db
		.collection(collections.stats)
		.findOne({ scope: "scenario", scenario: scenarioId });
	if (document) {
		return statsBody(document);
	}
	return fileRunStorage.readStats(scenarioId);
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
		if (catalog) {
			return catalog;
		}
		return fileRunStorage.loadScenarios();
	},
	loadInputs(scenarioId) {
		return fileRunStorage.loadInputs(scenarioId);
	},
	async resultExists(scenarioId, modelKey) {
		const db = await getDb();
		const document = await db
			.collection(collections.results)
			.findOne(
				{ scenario: scenarioId, key: modelKey },
				{ projection: { _id: 1 } },
			);
		if (document) {
			return true;
		}
		return fileRunStorage.resultExists(scenarioId, modelKey);
	},
	readHistoricModels(scenarioId) {
		return readHistoricForScenario(scenarioId);
	},
	readStats(scenarioId) {
		return readStatsForScenario(scenarioId);
	},
	async readTestMarkdown(scenarioId) {
		const db = await getDb();
		const scenario = await db
			.collection(collections.scenarios)
			.findOne(
				{ scenario: scenarioId },
				{ projection: { evaluation_section: 1, test: 1 } },
			);
		if (scenario && typeof scenario.evaluation_section === "string") {
			const stats = await readStatsForScenario(scenarioId);
			const body = isRecord(stats) ? stats : {};
			const models = Array.isArray(body.models)
				? body.models.filter(isLooseRecord)
				: [];
			const testInfo = isLooseRecord(scenario.test) ? scenario.test : {};
			const created = typeof body.run_time === "string" ? body.run_time : "";
			return appendEvaluationSection(
				testMarkdown(testInfo, scenarioId, created, models),
				scenario.evaluation_section,
			);
		}
		return fileRunStorage.readTestMarkdown(scenarioId);
	},
	async resultsMarkdownExists(scenarioId) {
		const db = await getDb();
		const scores = await db
			.collection(collections.scores)
			.findOne({ scenario: scenarioId }, { projection: { _id: 1 } });
		if (scores) {
			return true;
		}
		const scenario = await db
			.collection(collections.scenarios)
			.findOne(
				{ scenario: scenarioId },
				{ projection: { results_placeholder: 1 } },
			);
		if (scenario?.results_placeholder === true) {
			return true;
		}
		return fileRunStorage.resultsMarkdownExists(scenarioId);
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
		const scenarioUpdate: Record<string, unknown> = { scenario: scenarioId };
		if (Array.isArray(historic)) {
			scenarioUpdate.historic_models = historic;
		}
		if (testMd !== null) {
			scenarioUpdate.evaluation_section = evaluationSection(testMd);
		}
		if (files.some((file) => file.name === "results.md")) {
			scenarioUpdate.results_placeholder = true;
		}
		await scenarios.updateOne(
			{ scenario: scenarioId },
			{ $set: scenarioUpdate },
			{ upsert: true },
		);
		if (isRecord(stats)) {
			await db
				.collection(collections.stats)
				.replaceOne(
					{ scope: "scenario", scenario: scenarioId },
					{
						...withoutInternal(stats),
						scope: "scenario",
						scenario: scenarioId,
					},
					{ upsert: true },
				);
		}
		const modelRecord = modelFromList(historic, transcriptRecord.key);
		await db.collection(collections.results).replaceOne(
			{ scenario: scenarioId, key: transcriptRecord.key },
			{
				...withoutInternal(transcriptRecord),
				scenario: scenarioId,
				key: transcriptRecord.key,
				model: modelRecord,
				file: transcript.name.replace(/\.json$/, ".md"),
				finished_ms: Date.now(),
			},
			{ upsert: true },
		);
	},
	async saveHistoricModels(scenarioId, json) {
		const parsed = parseJson(json);
		if (!Array.isArray(parsed)) {
			throw new Error("Historic models must be a list.");
		}
		const db = await getDb();
		await db
			.collection(collections.scenarios)
			.updateOne(
				{ scenario: scenarioId },
				{ $set: { scenario: scenarioId, historic_models: parsed } },
				{ upsert: true },
			);
	},
	async saveHardware(json) {
		const parsed = parseJson(json);
		if (!isRecord(parsed)) {
			throw new Error("Hardware record must be an object.");
		}
		const db = await getDb();
		await db
			.collection(collections.meta)
			.replaceOne(
				{ name: "hardware" },
				{ ...withoutInternal(parsed), name: "hardware" },
				{ upsert: true },
			);
	},
	async readRootStats() {
		const db = await getDb();
		const document = await db
			.collection(collections.stats)
			.findOne({ scope: "root", scenario: null });
		if (document) {
			return statsBody(document);
		}
		return fileRunStorage.readRootStats();
	},
	async saveRootStats(json, _markdown) {
		const parsed = parseJson(json);
		if (!isRecord(parsed)) {
			throw new Error("Root stats must be an object.");
		}
		const db = await getDb();
		await db
			.collection(collections.stats)
			.replaceOne(
				{ scope: "root", scenario: null },
				{ ...withoutInternal(parsed), scope: "root", scenario: null },
				{ upsert: true },
			);
	},
	async listScenarioStats() {
		const db = await getDb();
		const documents = await db
			.collection(collections.stats)
			.find({ scope: "scenario" })
			.toArray();
		const byScenario = new Map<string, unknown>();
		for (const item of await fileRunStorage.listScenarioStats()) {
			byScenario.set(item.scenario, item.stats);
		}
		for (const document of documents) {
			if (typeof document.scenario !== "string" || !document.scenario) {
				continue;
			}
			byScenario.set(document.scenario, statsBody(document));
		}
		const stats: ScenarioStatsFile[] = [];
		for (const [scenario, value] of byScenario) {
			stats.push({ scenario, stats: value });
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
