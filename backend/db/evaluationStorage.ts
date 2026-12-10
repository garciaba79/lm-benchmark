/**
 * MongoDB scores and judge conversations.
 *
 * saveFiles parses the finished batch and writes complete documents.
 * A judge conversation is inserted only when it references the result
 * snapshots it scored. The score table is inserted for its own time.
 * Readers use the newest date. Older copies stay in place. A missing
 * document is missing. The judge instructions stay in
 * documentation/instructions.md.
 */

import {
	evaluationSection,
	transcriptMarkdownFromRecord,
} from "../services/benchmark/transcriptView.js";
import type {
	ChatMessage,
	ResultsDocument,
} from "../services/evaluate/types.js";
import {
	conversationMarkdown,
	resultsMarkdown,
} from "../services/evaluate/view.js";
import type {
	EvaluationFile,
	EvaluationJsonInfo,
	EvaluationStorage,
} from "../services/storage/evaluationFiles.js";
import { fileEvaluationStorage } from "../services/storage/evaluationFiles.js";
import { getDb } from "./connection.js";
import { findNewest, pickNewestBy, updateNewest } from "./current.js";
import { insertNewDocument } from "./documentId.js";
import {
	isRecord,
	parseJson,
	scenarioIdFrom,
	withoutInternal,
} from "./documents.js";
import {
	mongoRunStorage,
	readHistoricForScenario,
	readStatsForScenario,
} from "./runStorage.js";
import { liveFilter, markedScenarioIds } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";
import {
	evaluatedKeys,
	type ResultRef,
	scenarioLabels,
	scenarioVersionFrom,
} from "./snapshot.js";

const sideNames = new Set([
	"results.json",
	"results.md",
	"evaluation.json",
	"test.md",
	"models.json",
	"stats.json",
]);

export const mongoEvaluationStorage: EvaluationStorage = {
	async listScenarios() {
		const db = await getDb();
		const ids = new Set<string>();
		for (const name of [collections.results, collections.scores]) {
			const values = await db.collection(name).distinct("scenario");
			for (const value of values) {
				if (typeof value === "string" && value) {
					ids.add(value);
				}
			}
		}
		const marked = await markedScenarioIds();
		return [...ids]
			.filter((id) => !marked.has(id))
			.sort((left, right) => compareText(left, right))
			.map((id) => ({ id, directory: id }));
	},
	async findScenario(target) {
		const id = target.replaceAll("\\", "/").trim();
		if (!id) {
			return null;
		}
		const db = await getDb();
		const found = await db
			.collection(collections.results)
			.findOne({ scenario: id }, { projection: { _id: 1 } });
		const scores = found
			? found
			: await db
					.collection(collections.scores)
					.findOne({ scenario: id }, { projection: { _id: 1 } });
		if (!scores) {
			return null;
		}
		return { id, directory: id };
	},
	async exists(directory, name) {
		return mongoExists(scenarioIdFrom(directory), name);
	},
	async readJson(directory, name) {
		return readStoredJson(scenarioIdFrom(directory), name);
	},
	async readText(directory, name) {
		return readStoredText(scenarioIdFrom(directory), name);
	},
	readInstructions() {
		return fileEvaluationStorage.readInstructions();
	},
	async listEvaluationJson(directory) {
		const id = scenarioIdFrom(directory);
		const db = await getDb();
		const documents = await db
			.collection(collections.evaluations)
			.find(liveFilter({ scenario: id }))
			.toArray();
		const newest = pickNewestBy(documents, (document) => {
			if (typeof document.file === "string" && document.file) {
				return document.file;
			}
			return text(document.model);
		});
		const listed: EvaluationJsonInfo[] = newest.map((document) => ({
			name:
				typeof document.file === "string"
					? document.file
					: `evaluation-${safeModelName(text(document.model))}.json`,
			model: text(document.model),
			updated: typeof document.updated === "number" ? document.updated : 0,
		}));
		listed.sort((left, right) => compareText(left.name, right.name));
		return listed;
	},
	async coveredKeys(directory, keys) {
		return coveredResultKeys(scenarioIdFrom(directory), keys);
	},
	async saveFiles(directory, files) {
		const id = scenarioIdFrom(directory);
		const parsed = parseBatch(files);
		const db = await getDb();
		const results = parsed.conversation
			? await resultReferences(id, evaluatedKeys(parsed.conversation.record))
			: [];
		if (parsed.evaluationSection !== null) {
			await updateNewest(
				db.collection(collections.scenarios),
				{ scenario: id },
				{
					scenario: id,
					evaluation_section: parsed.evaluationSection,
					...scenarioLabels(id),
				},
			);
		}
		if (parsed.conversation) {
			const updated = Date.now();
			await insertNewDocument(db.collection(collections.evaluations), {
				...parsed.conversation.record,
				scenario: id,
				model: parsed.conversation.model,
				file: parsed.conversation.file,
				updated,
				created: new Date(updated).toISOString(),
				results,
			});
		}
		await insertNewDocument(db.collection(collections.scores), {
			...parsed.scores,
			scenario: id,
			created: new Date().toISOString(),
			...(results.length > 0 ? { results } : {}),
		});
	},
};

async function mongoExists(scenarioId: string, name: string): Promise<boolean> {
	if (name === "models.json") {
		const models = await readHistoricForScenario(scenarioId);
		return Array.isArray(models) && models.length > 0;
	}
	if (name === "stats.json") {
		const stats = await readStatsForScenario(scenarioId);
		return isRecord(stats);
	}
	const db = await getDb();
	if (name === "results.json") {
		const scores = await db
			.collection(collections.scores)
			.findOne(liveFilter({ scenario: scenarioId }), {
				projection: { _id: 1 },
			});
		return scores !== null;
	}
	if (name === "test.md") {
		const scenario = await findNewest(
			db.collection(collections.scenarios),
			liveFilter({ scenario: scenarioId }),
		);
		return scenario !== null;
	}
	if (name.startsWith("evaluation-") && name.endsWith(".json")) {
		const found = await db
			.collection(collections.evaluations)
			.findOne(liveFilter({ scenario: scenarioId, file: name }), {
				projection: { _id: 1 },
			});
		return found !== null;
	}
	if (name.endsWith(".md") && !sideNames.has(name)) {
		const found = await db
			.collection(collections.results)
			.findOne(liveFilter({ scenario: scenarioId, file: name }), {
				projection: { _id: 1 },
			});
		return found !== null;
	}
	return false;
}

async function readStoredJson(
	scenarioId: string,
	name: string,
): Promise<unknown> {
	if (name === "models.json") {
		const models = await readHistoricForScenario(scenarioId);
		return Array.isArray(models) ? models : null;
	}
	const db = await getDb();
	if (name === "stats.json") {
		const document = await findNewest(
			db.collection(collections.stats),
			liveFilter({ scope: "scenario", scenario: scenarioId }),
		);
		if (!document) {
			return null;
		}
		const body = withoutInternal(document);
		delete body.scope;
		return body;
	}
	if (name === "results.json") {
		const document = await findNewest(
			db.collection(collections.scores),
			liveFilter({ scenario: scenarioId }),
		);
		return document ? withoutInternal(document) : null;
	}
	if (name.startsWith("evaluation-") && name.endsWith(".json")) {
		const document = await findNewest(
			db.collection(collections.evaluations),
			liveFilter({ scenario: scenarioId, file: name }),
		);
		if (!document) {
			return null;
		}
		const body = withoutInternal(document);
		delete body.scenario;
		delete body.file;
		delete body.updated;
		return body;
	}
	return null;
}

async function readStoredText(
	scenarioId: string,
	name: string,
): Promise<string | null> {
	const db = await getDb();
	if (name === "results.md") {
		const document = await findNewest(
			db.collection(collections.scores),
			liveFilter({ scenario: scenarioId }),
		);
		if (!document) {
			return null;
		}
		return resultsMarkdown(
			withoutInternal(document) as unknown as ResultsDocument,
		);
	}
	if (name === "test.md") {
		return mongoRunStorage.readTestMarkdown(scenarioId);
	}
	if (name.startsWith("evaluation-") && name.endsWith(".md")) {
		const file = name.replace(/\.md$/, ".json");
		const document = await findNewest(
			db.collection(collections.evaluations),
			liveFilter({ scenario: scenarioId, file }),
		);
		if (!document || !Array.isArray(document.messages)) {
			return null;
		}
		return conversationMarkdown(document.messages as ChatMessage[]);
	}
	if (name.endsWith(".md") && !sideNames.has(name)) {
		const document = await findNewest(
			db.collection(collections.results),
			liveFilter({ scenario: scenarioId, file: name }),
		);
		if (!document || !isRecord(document)) {
			return null;
		}
		return transcriptMarkdownFromRecord(withoutInternal(document));
	}
	return null;
}

async function coveredResultKeys(
	scenarioId: string,
	keys: readonly string[],
): Promise<string[]> {
	const db = await getDb();
	const score = await findNewest(
		db.collection(collections.scores),
		liveFilter({ scenario: scenarioId }),
	);
	if (!score) {
		return [];
	}
	const links = Array.isArray(score.results) ? score.results : null;
	const covered: string[] = [];
	for (const key of keys) {
		const result = await findNewest(
			db.collection(collections.results),
			liveFilter({ scenario: scenarioId, key }),
		);
		const created =
			result && typeof result.created === "string" ? result.created : "";
		if (!created) {
			continue;
		}
		if (links) {
			const linked = links.some(
				(link) =>
					isRecord(link) &&
					link.scenario === scenarioId &&
					link.key === key &&
					link.created === created,
			);
			if (linked) {
				covered.push(key);
			}
			continue;
		}
		if (!scenarioVersionFrom(result?.scenario_version)) {
			covered.push(key);
		}
	}
	return covered;
}

async function resultReferences(
	scenarioId: string,
	keys: readonly string[],
): Promise<ResultRef[]> {
	if (keys.length === 0) {
		throw new Error("Evaluation requires a result snapshot.");
	}
	const db = await getDb();
	const refs: ResultRef[] = [];
	const missing: string[] = [];
	for (const key of keys) {
		const document = await findNewest(
			db.collection(collections.results),
			liveFilter({ scenario: scenarioId, key }),
		);
		const created =
			document && typeof document.created === "string" ? document.created : "";
		if (!created) {
			missing.push(key);
			continue;
		}
		refs.push({ scenario: scenarioId, key, created });
	}
	if (missing.length > 0) {
		throw new Error(
			`Evaluation requires a result snapshot for ${missing.join(", ")}.`,
		);
	}
	return refs;
}

function parseBatch(files: readonly EvaluationFile[]): {
	scores: Record<string, unknown>;
	conversation: {
		model: string;
		file: string;
		updated: number;
		record: Record<string, unknown>;
	} | null;
	evaluationSection: string | null;
} {
	const scoresText = named(files, "results.json");
	if (scoresText === null) {
		throw new Error("Score record is missing.");
	}
	const scores = parseJson(scoresText);
	if (!isRecord(scores)) {
		throw new Error("Score record must be an object.");
	}
	const conversationFile = files.find(
		(file) =>
			file.name.startsWith("evaluation-") &&
			file.name.endsWith(".json") &&
			file.name !== "evaluation.json",
	);
	let conversation: {
		model: string;
		file: string;
		updated: number;
		record: Record<string, unknown>;
	} | null = null;
	if (conversationFile) {
		const record = parseJson(conversationFile.content);
		if (
			!isRecord(record) ||
			typeof record.model !== "string" ||
			!record.model
		) {
			throw new Error("Evaluation record must include a judge model.");
		}
		conversation = {
			model: record.model,
			file: conversationFile.name,
			updated: updatedStamp(files, conversationFile.name),
			record: withoutInternal(record),
		};
	}
	const testMd = named(files, "test.md");
	return {
		scores: withoutInternal(scores),
		conversation,
		evaluationSection: testMd === null ? null : evaluationSection(testMd),
	};
}

function updatedStamp(
	files: readonly EvaluationFile[],
	fileName: string,
): number {
	const indexText = named(files, "evaluation.json");
	if (indexText === null) {
		return Date.now() / 1000;
	}
	const index = parseJson(indexText);
	if (!isRecord(index) || !Array.isArray(index.evaluations)) {
		return Date.now() / 1000;
	}
	for (const entry of index.evaluations) {
		if (!isRecord(entry) || entry.file !== fileName) {
			continue;
		}
		if (typeof entry.updated === "number") {
			return entry.updated;
		}
	}
	return Date.now() / 1000;
}

function named(files: readonly EvaluationFile[], name: string): string | null {
	return files.find((file) => file.name === name)?.content ?? null;
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
}

function safeModelName(modelName: string): string {
	return modelName.replaceAll("/", "-").replaceAll(" ", "-");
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
