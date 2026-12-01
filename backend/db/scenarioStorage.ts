/**
 * MongoDB scenario catalog.
 *
 * Question files stay in scenarios/. `pnpm scenarios` still scans those
 * files and copies the current questions, prompt, and inference onto the
 * newest scenario document. Older dated copies stay in place. Markdown is
 * not stored; scenariosMarkdown rebuilds it from the records. A missing
 * catalog document is missing.
 */

import { fileRunStorage } from "../services/storage/runFiles.js";
import { fileScenarioStorage } from "../services/storage/scenarioFiles.js";
import { getDb } from "./connection.js";
import {
	findNewest,
	pickNewestBy,
	updateNewest,
	versionMillis,
} from "./current.js";
import { isRecord, parseJson } from "./documents.js";
import { hasModelDocuments, loadModelDocuments } from "./modelsStorage.js";
import { collections } from "./setup-indexes.js";

const catalogMarker = "scenario_catalog";

type CatalogFields = {
	scenario: string;
	name: string;
	description: string;
	ready: boolean;
	status: string;
	mode: string;
	last_run: string | null;
	catalog: true;
	position: number;
	questions: string[];
	test: unknown;
	system_prompt: string | null;
	inference: unknown;
};

export async function readScenarioCatalog(): Promise<
	Record<string, unknown>[] | null
> {
	const db = await getDb();
	const marker = await db
		.collection(collections.meta)
		.findOne({ name: catalogMarker }, { projection: { _id: 1 } });
	if (!marker) {
		return null;
	}
	const documents = await db
		.collection(collections.scenarios)
		.find({ catalog: true })
		.toArray();
	const newest = pickNewestBy(documents, (document) => text(document.scenario));
	newest.sort((left, right) => {
		const leftPosition =
			typeof left.position === "number"
				? left.position
				: Number.MAX_SAFE_INTEGER;
		const rightPosition =
			typeof right.position === "number"
				? right.position
				: Number.MAX_SAFE_INTEGER;
		if (leftPosition !== rightPosition) {
			return leftPosition - rightPosition;
		}
		return compareText(text(left.scenario), text(right.scenario));
	});
	return newest.map((document) => ({
		scenario: text(document.scenario),
		name: text(document.name),
		description: text(document.description),
		ready: document.ready === true,
		status: text(document.status) || "none",
		mode: text(document.mode),
		last_run: text(document.last_run) || null,
	}));
}

export const mongoScenarioStorage = {
	scenariosDirectoryExists: () =>
		fileScenarioStorage.scenariosDirectoryExists(),
	scenarioIds: () => fileScenarioStorage.scenarioIds(),
	hasQuestionFile: (scenarioId: string) =>
		fileScenarioStorage.hasQuestionFile(scenarioId),
	testJsonExists: (scenarioId: string) =>
		fileScenarioStorage.testJsonExists(scenarioId),
	readTestJson: (scenarioId: string) =>
		fileScenarioStorage.readTestJson(scenarioId),
	async readModelsJson(): Promise<unknown> {
		if (!(await hasModelDocuments())) {
			return null;
		}
		return loadModelDocuments("active");
	},
	async readScenariosJson(): Promise<unknown> {
		return readScenarioCatalog();
	},
	async resultMtimeMs(
		scenarioId: string,
		modelKey: string,
	): Promise<number | null> {
		const db = await getDb();
		const document = await findNewest(db.collection(collections.results), {
			scenario: scenarioId,
			key: modelKey,
		});
		if (!document) {
			return null;
		}
		if (typeof document.finished_ms === "number") {
			return document.finished_ms;
		}
		const millis = versionMillis(document);
		return millis > 0 ? millis : null;
	},
	async saveScenarioList(
		json: string,
		_markdown: string | null,
	): Promise<void> {
		const records = catalogRecords(json);
		const db = await getDb();
		const scenarios = db.collection(collections.scenarios);
		for (const [position, record] of records.entries()) {
			const inputs = await fileRunStorage.loadInputs(record.scenario);
			const replacement: CatalogFields = {
				...record,
				catalog: true,
				position,
				questions: inputs.questions,
				test: inputs.testInfo,
				system_prompt: inputs.systemText,
				inference: inputs.inference,
			};
			await updateNewest(scenarios, { scenario: record.scenario }, replacement);
		}
		const ids = records.map((record) => record.scenario);
		await scenarios.updateMany(
			{ catalog: true, scenario: { $nin: ids } },
			{ $set: { catalog: false } },
		);
		await db
			.collection(collections.meta)
			.replaceOne(
				{ name: catalogMarker },
				{ name: catalogMarker, saved_at: new Date().toISOString() },
				{ upsert: true },
			);
	},
};

function catalogRecords(
	json: string,
): Omit<
	CatalogFields,
	"catalog" | "position" | "questions" | "test" | "system_prompt" | "inference"
>[] {
	const parsed = parseJson(json);
	if (!Array.isArray(parsed)) {
		throw new Error("Scenario catalog must be a list.");
	}
	const records = [];
	for (const item of parsed) {
		if (
			!isRecord(item) ||
			typeof item.scenario !== "string" ||
			!item.scenario
		) {
			continue;
		}
		records.push({
			scenario: item.scenario,
			name: text(item.name),
			description: text(item.description),
			ready: item.ready === true,
			status: text(item.status) || "none",
			mode: text(item.mode),
			last_run:
				typeof item.last_run === "string" && item.last_run
					? item.last_run
					: null,
		});
	}
	return records;
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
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
