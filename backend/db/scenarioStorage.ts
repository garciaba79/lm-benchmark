/**
 * MongoDB scenario catalog.
 *
 * Question files stay in scenarios/. `pnpm scenarios` still scans those
 * files. A change to the questions, test, system prompt, or inference
 * inserts a new dated scenario document. That copy keeps the helper
 * summary and deleted_at, and it starts with no run of its own.
 * The newest date is current.
 * Category is the parent folder. An unchanged definition updates that
 * newest copy and leaves older copies in place. Markdown is not stored.
 * A missing catalog document is missing.
 */

import { MetaName } from "../../shared/types/meta.js";
import {
	asScenarioMode,
	asScenarioStatus,
	ScenarioStatus,
} from "../../shared/types/scenario.js";
import { fileRunStorage } from "../services/storage/runFiles.js";
import {
	type CatalogWrite,
	fileScenarioStorage,
} from "../services/storage/scenarioFiles.js";
import { getDb } from "./connection.js";
import { findNewest, pickNewestBy, versionMillis } from "./current.js";
import { insertNewDocument, replaceNamed } from "./documentId.js";
import { isRecord, parseJson } from "./documents.js";
import { hasModelDocuments, loadModelDocuments } from "./modelsStorage.js";
import { liveFilter, loadPurgedScenarioIds } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";
import {
	definitionFrom,
	resultCountsForScenario,
	sameScenarioDefinition,
	scenarioLabels,
	stringList,
} from "./snapshot.js";

const catalogMarker = MetaName.ScenarioCatalog;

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
	const documents = await db
		.collection(collections.scenarios)
		.find({ catalog: true })
		.toArray();
	// The marker records a pnpm scenarios save. Import and the editor
	// store catalog documents without it, and those documents are the catalog.
	if (documents.length === 0) {
		const marker = await db
			.collection(collections.meta)
			.findOne({ name: catalogMarker }, { projection: { _id: 1 } });
		if (!marker) {
			return null;
		}
	}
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
	/** Milliseconds of the newest result that belongs to the current copy. */
	async resultMtimeMs(
		scenarioId: string,
		modelKey: string,
	): Promise<number | null> {
		const db = await getDb();
		const scenario = await findNewest(
			db.collection(collections.scenarios),
			liveFilter({ scenario: scenarioId, catalog: { $ne: false } }),
		);
		const document = await findNewest(
			db.collection(collections.results),
			liveFilter({ scenario: scenarioId, key: modelKey }),
		);
		if (!document || !scenario) {
			return null;
		}
		if (!resultBelongsToScenario(document, scenario, scenarioId)) {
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
	): Promise<CatalogWrite> {
		const records = catalogRecords(json);
		const db = await getDb();
		const scenarios = db.collection(collections.scenarios);
		const purged = await loadPurgedScenarioIds();
		let added = 0;
		let changed = 0;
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
			const definition = definitionFrom(replacement);
			const current = await findNewest(scenarios, {
				scenario: record.scenario,
			});
			if (!current && purged.has(record.scenario)) {
				continue;
			}
			const labels = scenarioLabels(record.scenario);
			const stored = current
				? definitionFrom({
						questions: current.questions,
						test: current.test,
						system_prompt: current.system_prompt,
						inference: current.inference,
					})
				: null;
			if (!current || !stored || !sameScenarioDefinition(stored, definition)) {
				if (current) {
					changed += 1;
				} else {
					added += 1;
				}
				await insertNewDocument(scenarios, {
					...carriedFields(current),
					...replacement,
					...labels,
					...(current ? { status: ScenarioStatus.None, last_run: null } : {}),
					created: versionCreated(current?.created),
				});
				continue;
			}
			if (surfaceChanged(current, replacement)) {
				changed += 1;
			}
			await scenarios.updateOne(
				{ _id: current._id },
				{ $set: { ...replacement, ...labels } },
			);
		}
		const ids = records.map((record) => record.scenario);
		const listed = new Set(ids);
		const catalogIds = await scenarios.distinct("scenario", { catalog: true });
		let removed = 0;
		for (const id of catalogIds) {
			if (typeof id === "string" && id && !listed.has(id)) {
				removed += 1;
			}
		}
		await scenarios.updateMany(
			{ catalog: true, scenario: { $nin: ids } },
			{ $set: { catalog: false } },
		);
		await replaceNamed(db.collection(collections.meta), catalogMarker, {
			saved_at: new Date().toISOString(),
		});
		return { added, changed, removed };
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
			status: asScenarioStatus(item.status),
			mode: asScenarioMode(item.mode),
			last_run:
				typeof item.last_run === "string" && item.last_run
					? item.last_run
					: null,
		});
	}
	return records;
}

function carriedFields(
	document: Record<string, unknown> | null,
): Record<string, unknown> {
	if (!document) {
		return {};
	}
	const carried: Record<string, unknown> = {};
	for (const field of ["helper_summary", "deleted_at"] as const) {
		if (field in document) {
			carried[field] = document[field];
		}
	}
	return carried;
}

function versionCreated(current: unknown): string {
	const created = new Date().toISOString();
	if (typeof current === "string" && current === created) {
		return new Date(Date.parse(created) + 1).toISOString();
	}
	return created;
}

function surfaceChanged(
	current: Record<string, unknown>,
	next: CatalogFields,
): boolean {
	const lastRun = text(current.last_run) || null;
	return (
		text(current.name) !== next.name ||
		text(current.description) !== next.description ||
		(current.ready === true) !== next.ready ||
		(text(current.status) || "none") !== next.status ||
		text(current.mode) !== next.mode ||
		lastRun !== next.last_run
	);
}

export function resultMatchesScenarioCopy(
	result: Record<string, unknown>,
	scenario: Record<string, unknown>,
	scenarioId: string,
): boolean {
	return resultBelongsToScenario(result, scenario, scenarioId);
}

function resultBelongsToScenario(
	result: Record<string, unknown>,
	scenario: Record<string, unknown>,
	scenarioId: string,
): boolean {
	const created = typeof scenario.created === "string" ? scenario.created : "";
	const inference = isRecord(scenario.inference) ? scenario.inference : {};
	return resultCountsForScenario(result, {
		scenario: scenarioId,
		created,
		questions: stringList(scenario.questions) ?? [],
		systemPrompt: scenarioPrompt(scenario, inference),
		inference,
	});
}

function scenarioPrompt(
	scenario: Record<string, unknown>,
	inference: Record<string, unknown>,
): string | null {
	const test = isRecord(scenario.test) ? scenario.test : {};
	if (test.system_prompt === false) {
		return null;
	}
	if (typeof test.system === "string" && test.system.trim()) {
		return test.system.trim();
	}
	if (typeof inference.system === "string" && inference.system.trim()) {
		return inference.system.trim();
	}
	if (
		typeof scenario.system_prompt === "string" &&
		scenario.system_prompt.trim()
	) {
		return scenario.system_prompt.trim();
	}
	return null;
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
