import { isRecord } from "../benchmark/records.js";
import type {
	ModelScore,
	ParsedEvaluation,
	PublicResults,
	ResultsDocument,
	UsageCounts,
} from "./types.js";

const scoreFields = [
	"correctness",
	"quality",
	"task_understanding",
	"instruction_following",
	"usefulness",
	"faithfulness",
] as const;

const textFields = ["pros", "cons", "notes"] as const;

const usageFields = [
	"requests",
	"prompt_tokens",
	"completion_tokens",
	"total_tokens",
] as const;

export class ScoreError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ScoreError";
	}
}

export type MergeOutcome = {
	document: ResultsDocument | null;
	error: string | null;
	kept: string[];
};

export function blankResults(
	scenario: string,
	judgeModel: string,
): ResultsDocument {
	return {
		version: 1,
		scenario,
		judge_model: judgeModel,
		summary: "",
		takeaways: [],
		practical: [],
		notes: [],
		models: [],
	};
}

export function publicResults(document: ResultsDocument): PublicResults {
	return {
		summary: document.summary,
		takeaways: [...document.takeaways],
		practical: [...document.practical],
		notes: [...document.notes],
		models: document.models.map(orderedModel),
	};
}

export function orderedModel(model: ModelScore): ModelScore {
	return {
		key: model.key,
		avg_tps: model.avg_tps,
		correctness: model.correctness,
		quality: model.quality,
		task_understanding: model.task_understanding,
		instruction_following: model.instruction_following,
		usefulness: model.usefulness,
		faithfulness: model.faithfulness,
		pros: model.pros,
		cons: model.cons,
		notes: model.notes,
	};
}

export function blankUsage(): UsageCounts {
	return {
		requests: 0,
		prompt_tokens: 0,
		completion_tokens: 0,
		total_tokens: 0,
	};
}

export function usageCounts(value: unknown): UsageCounts | null {
	if (!isRecord(value)) {
		return null;
	}
	const counts = blankUsage();
	for (const field of usageFields) {
		const raw = value[field] ?? 0;
		if (typeof raw !== "number" || !Number.isFinite(raw)) {
			return null;
		}
		const number = Math.trunc(raw);
		if (number < 0) {
			return null;
		}
		counts[field] = number;
	}
	return counts;
}

export function addUsage(base: UsageCounts, extra: UsageCounts): UsageCounts {
	return {
		requests: base.requests + extra.requests,
		prompt_tokens: base.prompt_tokens + extra.prompt_tokens,
		completion_tokens: base.completion_tokens + extra.completion_tokens,
		total_tokens: base.total_tokens + extra.total_tokens,
	};
}

export function usageSince(
	start: UsageCounts,
	current: UsageCounts,
): UsageCounts {
	return {
		requests: Math.max(0, current.requests - start.requests),
		prompt_tokens: Math.max(0, current.prompt_tokens - start.prompt_tokens),
		completion_tokens: Math.max(
			0,
			current.completion_tokens - start.completion_tokens,
		),
		total_tokens: Math.max(0, current.total_tokens - start.total_tokens),
	};
}

export function scriptTps(
	key: string,
	tpsMap: ReadonlyMap<string, unknown>,
	fallback: unknown,
): number | null {
	const raw = tpsMap.get(key);
	if (isFiniteNumber(raw)) {
		return pythonRound(raw);
	}
	if (isFiniteNumber(fallback) && fallback >= 0) {
		return pythonRound(fallback);
	}
	return null;
}

export function parseEvaluation(text: string): ParsedEvaluation {
	const data = extractJsonObject(text);
	const summary = data.summary;
	if (typeof summary !== "string") {
		throw new ScoreError("summary must be a string");
	}
	const models = data.models;
	if (!Array.isArray(models)) {
		throw new ScoreError("models must be an array");
	}
	return {
		summary: summary.trim(),
		takeaways: stringList(data.takeaways, "takeaways"),
		practical: stringList(data.practical, "practical"),
		notes: stringList(data.notes, "notes"),
		models,
	};
}

export function sortModels(models: readonly ModelScore[]): ModelScore[] {
	return [...models].sort(compareModels);
}

export function mergeResults(
	document: ResultsDocument,
	parsed: ParsedEvaluation,
	batchKeys: readonly string[],
	allowedKeys: ReadonlySet<string>,
	tpsMap: ReadonlyMap<string, unknown>,
): MergeOutcome {
	const byKey = new Map<string, ModelScore>();
	for (const model of document.models) {
		if (model.key) {
			byKey.set(model.key, orderedModel(model));
		}
	}

	const problems: string[] = [];
	const returned = new Map<string, ModelScore>();
	for (const item of parsed.models) {
		try {
			const record = normalizeModel(item, tpsMap);
			if (!allowedKeys.has(record.key)) {
				continue;
			}
			returned.set(record.key, record);
		} catch (error) {
			if (error instanceof ScoreError) {
				problems.push(error.message);
				continue;
			}
			throw error;
		}
	}

	const missing = batchKeys.filter((key) => !returned.has(key));
	const batchProblems: string[] = [];
	const kept: string[] = [];
	for (const problem of problems) {
		if (batchKeys.some((key) => problem.startsWith(`${key} `))) {
			batchProblems.push(problem);
		} else if (!hasAllowedPrefix(problem, allowedKeys)) {
			batchProblems.push(problem);
		} else {
			kept.push(problem);
		}
	}
	if (missing.length > 0 || batchProblems.length > 0) {
		const parts: string[] = [];
		if (missing.length > 0) {
			parts.push(`missing models: ${missing.join(", ")}`);
		}
		if (batchProblems.length > 0) {
			parts.push(batchProblems.join("; "));
		}
		return { document: null, error: parts.join(". "), kept };
	}

	for (const [key, record] of returned) {
		byKey.set(key, record);
	}
	for (const [key, record] of byKey) {
		record.avg_tps = scriptTps(key, tpsMap, record.avg_tps);
		byKey.set(key, orderedModel(record));
	}

	const merged: ResultsDocument = {
		...document,
		summary: parsed.summary ? parsed.summary : document.summary,
		takeaways:
			parsed.takeaways.length > 0 ? parsed.takeaways : document.takeaways,
		practical:
			parsed.practical.length > 0 ? parsed.practical : document.practical,
		notes: parsed.notes.length > 0 ? parsed.notes : document.notes,
		models: sortModels([...byKey.values()]),
	};
	return { document: merged, error: null, kept };
}

export function loadResultsDocument(
	data: unknown,
	scenario: string,
	judgeModel: string,
): ResultsDocument {
	const document = blankResults(scenario, judgeModel);
	if (!isRecord(data)) {
		return document;
	}
	if (typeof data.summary === "string") {
		document.summary = data.summary.trim();
	}
	try {
		document.takeaways = stringList(data.takeaways, "takeaways");
		document.practical = stringList(data.practical, "practical");
		document.notes = stringList(data.notes, "notes");
	} catch (error) {
		if (!(error instanceof ScoreError)) {
			throw error;
		}
	}
	const models: ModelScore[] = [];
	const items = Array.isArray(data.models) ? data.models : [];
	for (const item of items) {
		if (!isRecord(item) || !item.key) {
			continue;
		}
		try {
			models.push(normalizeModel(item, new Map()));
		} catch (error) {
			if (error instanceof ScoreError) {
				continue;
			}
			throw error;
		}
	}
	document.models = sortModels(models);
	return document;
}

export function normalizeModel(
	item: unknown,
	tpsMap: ReadonlyMap<string, unknown>,
): ModelScore {
	if (!isRecord(item)) {
		throw new ScoreError("a model entry must be an object");
	}
	const rawKey = item.key;
	if (typeof rawKey !== "string" || !rawKey.trim()) {
		throw new ScoreError("a model entry is missing key");
	}
	const key = rawKey.trim();
	const record: ModelScore = {
		key,
		avg_tps: scriptTps(key, tpsMap, item.avg_tps),
		correctness: null,
		quality: null,
		task_understanding: null,
		instruction_following: null,
		usefulness: null,
		faithfulness: null,
		pros: "",
		cons: "",
		notes: "",
	};
	for (const field of scoreFields) {
		if (!(field in item)) {
			throw new ScoreError(`${key} is missing ${field}`);
		}
		record[field] = asScore(item[field], key, field);
	}
	for (const field of textFields) {
		let value = item[field] ?? "";
		if (value === null) {
			value = "";
		}
		if (typeof value !== "string") {
			throw new ScoreError(`${key} ${field} must be a string`);
		}
		record[field] = value.trim();
	}
	return orderedModel(record);
}

export function loadMessages(
	data: unknown,
): { role: string; content: string }[] {
	if (!isRecord(data) || !Array.isArray(data.messages)) {
		return [];
	}
	const messages: { role: string; content: string }[] = [];
	for (const item of data.messages) {
		if (!isRecord(item)) {
			continue;
		}
		messages.push({
			role: typeof item.role === "string" ? item.role : "user",
			content: typeof item.content === "string" ? item.content : "",
		});
	}
	return messages;
}

function extractJsonObject(text: string): Record<string, unknown> {
	let raw = text.trim();
	if (raw.startsWith("```")) {
		let lines = raw.split("\n");
		lines = lines.slice(1);
		const last = lines.at(-1);
		if (last?.trim().startsWith("```")) {
			lines = lines.slice(0, -1);
		}
		raw = lines.join("\n").trim();
	}
	const parsed = parseObject(raw) ?? parseSlice(raw);
	if (!parsed) {
		throw new ScoreError("the reply is not a JSON object");
	}
	return parsed;
}

function parseObject(raw: string): Record<string, unknown> | null {
	try {
		const data: unknown = JSON.parse(raw);
		if (!isRecord(data)) {
			throw new ScoreError("the reply must be a JSON object");
		}
		return data;
	} catch (error) {
		if (error instanceof ScoreError) {
			throw error;
		}
		return null;
	}
}

function parseSlice(raw: string): Record<string, unknown> | null {
	const start = raw.indexOf("{");
	const end = raw.lastIndexOf("}");
	if (start < 0 || end <= start) {
		return null;
	}
	try {
		const data: unknown = JSON.parse(raw.slice(start, end + 1));
		if (!isRecord(data)) {
			throw new ScoreError("the reply must be a JSON object");
		}
		return data;
	} catch (error) {
		if (error instanceof ScoreError) {
			throw error;
		}
		const message = error instanceof Error ? error.message : String(error);
		throw new ScoreError(`the reply is not valid JSON (${message})`);
	}
}

function stringList(value: unknown, field: string): string[] {
	if (value === null || value === undefined) {
		return [];
	}
	if (typeof value === "string") {
		const text = value.trim();
		return text ? [text] : [];
	}
	if (Array.isArray(value)) {
		const items: string[] = [];
		for (const item of value) {
			if (typeof item !== "string") {
				throw new ScoreError(`${field} must be an array of strings`);
			}
			const text = item.trim();
			if (text) {
				items.push(text);
			}
		}
		return items;
	}
	throw new ScoreError(`${field} must be an array of strings`);
}

function asScore(value: unknown, key: string, field: string): number | null {
	if (value === null) {
		return null;
	}
	if (typeof value === "boolean" || typeof value !== "number") {
		throw new ScoreError(
			`${key} ${field} must be an integer from 0 to 100 or null`,
		);
	}
	if (!Number.isInteger(value) || value < 0 || value > 100) {
		throw new ScoreError(
			`${key} ${field} must be an integer from 0 to 100 or null`,
		);
	}
	return value;
}

function compareModels(left: ModelScore, right: ModelScore): number {
	const correctness =
		scoreRank(right.correctness) - scoreRank(left.correctness);
	if (correctness !== 0) {
		return correctness;
	}
	const quality = scoreRank(right.quality) - scoreRank(left.quality);
	if (quality !== 0) {
		return quality;
	}
	if (left.key < right.key) {
		return -1;
	}
	if (left.key > right.key) {
		return 1;
	}
	return 0;
}

function scoreRank(value: number | null): number {
	return typeof value === "number" ? value : -1;
}

function hasAllowedPrefix(
	problem: string,
	allowedKeys: ReadonlySet<string>,
): boolean {
	for (const key of allowedKeys) {
		if (problem.startsWith(`${key} `)) {
			return true;
		}
	}
	return false;
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === "number" && Number.isFinite(value);
}

function pythonRound(value: number): number {
	const negative = value < 0;
	const absolute = Math.abs(value);
	const floor = Math.floor(absolute);
	const fraction = absolute - floor;
	let rounded = floor;
	if (fraction > 0.5) {
		rounded = floor + 1;
	} else if (fraction === 0.5) {
		rounded = floor % 2 === 0 ? floor : floor + 1;
	}
	return negative ? -rounded : rounded;
}
