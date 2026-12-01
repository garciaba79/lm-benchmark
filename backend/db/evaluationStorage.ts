/**
 * MongoDB scores and judge conversations.
 *
 * saveFiles parses the finished batch and writes complete documents.
 * The score document is replaced last. Markdown views are rebuilt from
 * those documents. A missing document is still read from results/ until
 * step 5 copies the older files.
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
	EvaluationStorage,
} from "../services/storage/evaluationFiles.js";
import { fileEvaluationStorage } from "../services/storage/evaluationFiles.js";
import { getDb } from "./connection.js";
import {
	isRecord,
	parseJson,
	resultsDirectory,
	scenarioIdFrom,
	withoutInternal,
} from "./documents.js";
import {
	mongoRunStorage,
	readHistoricForScenario,
	readStatsForScenario,
} from "./runStorage.js";
import { collections } from "./setup-indexes.js";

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
		const listed = await fileEvaluationStorage.listScenarios();
		const seen = new Set(listed.map((scenario) => scenario.id));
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
		const extra = [...ids]
			.filter((id) => !seen.has(id))
			.sort((left, right) => compareText(left, right));
		for (const id of extra) {
			listed.push({ id, directory: id });
		}
		return listed;
	},
	async findScenario(target) {
		const fromFile = await fileEvaluationStorage.findScenario(target);
		if (fromFile) {
			return fromFile;
		}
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
		if (await mongoExists(scenarioIdFrom(directory), name)) {
			return true;
		}
		const folder = resultsDirectory(directory);
		if (!folder) {
			return false;
		}
		return fileEvaluationStorage.exists(folder, name);
	},
	async readJson(directory, name) {
		const id = scenarioIdFrom(directory);
		const stored = await readStoredJson(id, name);
		if (stored !== undefined) {
			return stored;
		}
		const folder = resultsDirectory(directory);
		if (!folder) {
			return null;
		}
		return fileEvaluationStorage.readJson(folder, name);
	},
	async readText(directory, name) {
		const id = scenarioIdFrom(directory);
		const stored = await readStoredText(id, name);
		if (stored !== undefined) {
			return stored;
		}
		const folder = resultsDirectory(directory);
		if (!folder) {
			return null;
		}
		return fileEvaluationStorage.readText(folder, name);
	},
	readInstructions() {
		return fileEvaluationStorage.readInstructions();
	},
	async listEvaluationJson(directory) {
		const id = scenarioIdFrom(directory);
		const db = await getDb();
		const documents = await db
			.collection(collections.evaluations)
			.find({ scenario: id })
			.sort({ file: 1, model: 1 })
			.toArray();
		if (documents.length === 0) {
			const folder = resultsDirectory(directory);
			if (!folder) {
				return [];
			}
			return fileEvaluationStorage.listEvaluationJson(folder);
		}
		return documents.map((document) => ({
			name:
				typeof document.file === "string"
					? document.file
					: `evaluation-${safeModelName(text(document.model))}.json`,
			model: text(document.model),
			updated: typeof document.updated === "number" ? document.updated : 0,
		}));
	},
	async saveFiles(directory, files) {
		const id = scenarioIdFrom(directory);
		const parsed = parseBatch(files);
		const db = await getDb();
		if (parsed.conversation) {
			await db.collection(collections.evaluations).replaceOne(
				{ scenario: id, model: parsed.conversation.model },
				{
					...parsed.conversation.record,
					scenario: id,
					model: parsed.conversation.model,
					file: parsed.conversation.file,
					updated: parsed.conversation.updated,
				},
				{ upsert: true },
			);
		}
		if (parsed.evaluationSection !== null) {
			await db.collection(collections.scenarios).updateOne(
				{ scenario: id },
				{
					$set: {
						scenario: id,
						evaluation_section: parsed.evaluationSection,
					},
				},
				{ upsert: true },
			);
		}
		await db
			.collection(collections.scores)
			.replaceOne(
				{ scenario: id },
				{ ...parsed.scores, scenario: id },
				{ upsert: true },
			);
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
			.findOne({ scenario: scenarioId }, { projection: { _id: 1 } });
		return scores !== null;
	}
	if (name === "test.md") {
		const scenario = await db
			.collection(collections.scenarios)
			.findOne(
				{ scenario: scenarioId },
				{ projection: { evaluation_section: 1 } },
			);
		return typeof scenario?.evaluation_section === "string";
	}
	if (name.startsWith("evaluation-") && name.endsWith(".json")) {
		const found = await db
			.collection(collections.evaluations)
			.findOne(
				{ scenario: scenarioId, file: name },
				{ projection: { _id: 1 } },
			);
		return found !== null;
	}
	if (name.endsWith(".md") && !sideNames.has(name)) {
		const found = await db
			.collection(collections.results)
			.findOne(
				{ scenario: scenarioId, file: name },
				{ projection: { _id: 1 } },
			);
		return found !== null;
	}
	return false;
}

async function readStoredJson(
	scenarioId: string,
	name: string,
): Promise<unknown | undefined> {
	if (name === "models.json") {
		const models = await readHistoricForScenario(scenarioId);
		if (Array.isArray(models)) {
			return models;
		}
		return undefined;
	}
	if (name === "stats.json") {
		const db = await getDb();
		const document = await db
			.collection(collections.stats)
			.findOne({ scope: "scenario", scenario: scenarioId });
		if (!document) {
			return undefined;
		}
		const body = withoutInternal(document);
		delete body.scope;
		return body;
	}
	if (name === "results.json") {
		const db = await getDb();
		const document = await db
			.collection(collections.scores)
			.findOne({ scenario: scenarioId });
		if (!document) {
			return undefined;
		}
		return withoutInternal(document);
	}
	if (name.startsWith("evaluation-") && name.endsWith(".json")) {
		const db = await getDb();
		const document = await db
			.collection(collections.evaluations)
			.findOne({ scenario: scenarioId, file: name });
		if (!document) {
			return undefined;
		}
		const body = withoutInternal(document);
		delete body.scenario;
		delete body.file;
		delete body.updated;
		return body;
	}
	return undefined;
}

async function readStoredText(
	scenarioId: string,
	name: string,
): Promise<string | null | undefined> {
	const db = await getDb();
	if (name === "results.md") {
		const document = await db
			.collection(collections.scores)
			.findOne({ scenario: scenarioId });
		if (!document) {
			return undefined;
		}
		return resultsMarkdown(withoutInternal(document) as ResultsDocument);
	}
	if (name === "test.md") {
		const scenario = await db
			.collection(collections.scenarios)
			.findOne(
				{ scenario: scenarioId },
				{ projection: { evaluation_section: 1 } },
			);
		if (!scenario || typeof scenario.evaluation_section !== "string") {
			return undefined;
		}
		return mongoRunStorage.readTestMarkdown(scenarioId);
	}
	if (name.startsWith("evaluation-") && name.endsWith(".md")) {
		const file = name.replace(/\.md$/, ".json");
		const document = await db
			.collection(collections.evaluations)
			.findOne({ scenario: scenarioId, file });
		if (!document || !Array.isArray(document.messages)) {
			return undefined;
		}
		return conversationMarkdown(document.messages as ChatMessage[]);
	}
	if (name.endsWith(".md") && !sideNames.has(name)) {
		const document = await db
			.collection(collections.results)
			.findOne({ scenario: scenarioId, file: name });
		if (!document || !isRecord(document)) {
			return undefined;
		}
		return transcriptMarkdownFromRecord(withoutInternal(document));
	}
	return undefined;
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
