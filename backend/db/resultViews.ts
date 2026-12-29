/**
 * Read stored results for the Results page.
 * This read does not call LM Studio.
 */

import type { ModelDocument } from "../../shared/types/model.js";
import type {
	ResultIndex,
	ResultIndexEvaluation,
	ResultIndexScenario,
	ResultTurnView,
	ResultView,
} from "../../shared/types/resultView.js";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import { isDocumentId } from "../../shared/types/scenarioKey.js";
import { parseDate } from "../services/import/dates.js";
import { getDb } from "./connection.js";
import { isRecord } from "./documents.js";
import { liveFilter, scenarioIsActive } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";

const legacyProvider = "grok_api";
const legacyModel = "grok-4.3";

export async function listResultIndex(): Promise<ResultIndex> {
	const db = await getDb();
	const scenarios = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.find({ catalog: { $ne: false } })
		.toArray();
	const byKey = new Map<string, ScenarioDocument>();
	for (const scenario of scenarios) {
		if (scenario.scenario && scenarioIsActive(scenario)) {
			byKey.set(scenario.scenario, scenario);
		}
	}
	const scenarioKeys = [...byKey.keys()];
	const [modelRows, results, scores, evaluations] = await Promise.all([
		loadActiveModels(),
		scenarioKeys.length === 0
			? Promise.resolve([])
			: db
					.collection(collections.results)
					.find(liveFilter({ scenario: { $in: scenarioKeys } }), {
						projection: {
							scenario: 1,
							key: 1,
							created: 1,
							finished_ms: 1,
							display_name: 1,
							model: 1,
						},
					})
					.toArray(),
		scenarioKeys.length === 0
			? Promise.resolve([])
			: db
					.collection(collections.scores)
					.find(liveFilter({ scenario: { $in: scenarioKeys } }), {
						projection: {
							scenario: 1,
							provider: 1,
							judge_model: 1,
							created: 1,
						},
					})
					.toArray(),
		scenarioKeys.length === 0
			? Promise.resolve([])
			: db
					.collection(collections.evaluations)
					.find(liveFilter({ scenario: { $in: scenarioKeys } }), {
						projection: {
							scenario: 1,
							provider: 1,
							model: 1,
							created: 1,
						},
					})
					.toArray(),
	]);
	const grouped = new Map<string, ResultIndexScenario>();
	let newest: ResultIndex["newest"] = null;
	let newestMs = Number.NEGATIVE_INFINITY;
	for (const document of results) {
		const record = asRecord(document);
		if (!record) {
			continue;
		}
		const scenarioKey = text(record.scenario);
		const modelKey = text(record.key);
		const scenario = byKey.get(scenarioKey);
		const model = modelRows.get(modelKey);
		if (!scenario || !modelKey || !model) {
			continue;
		}
		const row = grouped.get(scenarioKey) ?? {
			id: scenario._id,
			scenario: scenarioKey,
			name: scenarioName(scenario),
			models: [],
			evaluations: [],
		};
		if (!row.models.some((item) => item.key === modelKey)) {
			row.models.push({
				id: model.id,
				key: modelKey,
				displayName: modelName(model, record),
			});
		}
		grouped.set(scenarioKey, row);
		const stamp = resultMillis(record);
		if (stamp !== null && stamp >= newestMs) {
			newestMs = stamp;
			newest = { scenarioId: scenario._id, modelId: model.id };
		}
	}
	addEvaluations(grouped, scores, "judge_model");
	addEvaluations(grouped, evaluations, "model");
	const listed = [...grouped.values()];
	listed.sort((left, right) => compareText(left.name, right.name));
	for (const row of listed) {
		row.models.sort((left, right) =>
			compareText(left.displayName, right.displayName),
		);
		row.evaluations.sort(comparePair);
	}
	return { newest, scenarios: listed };
}

export async function loadResultView(
	scenarioId: string,
	modelId: string,
): Promise<ResultView | null> {
	const scenarioDocumentId = scenarioId.trim();
	const modelDocumentId = modelId.trim();
	if (!isDocumentId(scenarioDocumentId) || !isDocumentId(modelDocumentId)) {
		return null;
	}
	const db = await getDb();
	const scenario = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.findOne({ _id: scenarioDocumentId });
	const model = await db
		.collection<ModelDocument>(collections.models)
		.findOne({ _id: modelDocumentId });
	if (!scenario?.scenario || !model?.key) {
		return null;
	}
	const scenarioKey = scenario.scenario;
	const key = model.key;
	const result = asRecord(
		await db
			.collection(collections.results)
			.findOne(liveFilter({ scenario: scenarioKey, key })),
	);
	if (!result) {
		return null;
	}
	const messages = turnViews(result.messages);
	const stats = turnStats(messages);
	const contextLength = contextLengthFrom(result);
	return {
		id: scenario._id,
		modelId: model._id,
		scenario: scenarioKey,
		name: scenarioName(scenario),
		key,
		displayName: modelDisplayName(result, model, key),
		finished: finishedIso(result),
		totalSeconds: stats.totalSeconds,
		avgTps: stats.avgTps,
		contextUsed: contextUsedFrom(stats.percent, contextLength),
		contextLength,
		inference: inferenceFrom(result),
		systemPrompt: systemPromptFrom(result),
		messages,
	};
}

function addEvaluations(
	grouped: Map<string, ResultIndexScenario>,
	documents: readonly unknown[],
	modelField: "judge_model" | "model",
): void {
	for (const document of documents) {
		const record = asRecord(document);
		if (!record) {
			continue;
		}
		const scenarioKey = text(record.scenario);
		const row = grouped.get(scenarioKey);
		if (!row) {
			continue;
		}
		const provider = storedProvider(record.provider);
		const model = storedModel(record[modelField]);
		const created = text(record.created);
		const pair = row.evaluations.find(
			(item) => item.provider === provider && item.model === model,
		);
		if (!pair) {
			row.evaluations.push({ provider, model, created });
			continue;
		}
		if (created && created > pair.created) {
			pair.created = created;
		}
	}
}

async function loadActiveModels(): Promise<
	Map<string, { id: string; key: string; displayName: string }>
> {
	const db = await getDb();
	const documents = await db
		.collection(collections.models)
		.find({ active: true }, { projection: { key: 1, display_name: 1 } })
		.toArray();
	const models = new Map<
		string,
		{ id: string; key: string; displayName: string }
	>();
	for (const document of documents) {
		const key = text(document.key);
		const id = text(document._id);
		if (!key || !id) {
			continue;
		}
		models.set(key, {
			id,
			key,
			displayName: text(document.display_name) || key,
		});
	}
	return models;
}

function turnViews(value: unknown): ResultTurnView[] {
	if (!Array.isArray(value)) {
		return [];
	}
	const turns: ResultTurnView[] = [];
	for (const item of value) {
		const record = asRecord(item);
		if (!record) {
			continue;
		}
		const role = text(record.role);
		if (role !== "user" && role !== "assistant") {
			continue;
		}
		turns.push({
			role,
			content: typeof record.content === "string" ? record.content : "",
			statsLine: text(record.stats_line) || null,
		});
	}
	return turns;
}

function turnStats(messages: readonly ResultTurnView[]): {
	totalSeconds: number | null;
	avgTps: number | null;
	percent: number | null;
} {
	let seconds = 0;
	let tokens = 0;
	let tpsTotal = 0;
	let tpsCount = 0;
	let sawSeconds = false;
	let sawTokens = false;
	let percent: number | null = null;
	for (const message of messages) {
		if (message.role !== "assistant" || !message.statsLine) {
			continue;
		}
		const parsed = parseStatsLine(message.statsLine);
		if (parsed.seconds !== null) {
			seconds += parsed.seconds;
			sawSeconds = true;
		}
		if (parsed.tokens !== null) {
			tokens += parsed.tokens;
			sawTokens = true;
		}
		if (parsed.tps !== null) {
			tpsTotal += parsed.tps;
			tpsCount += 1;
		}
		if (parsed.percent !== null) {
			percent = parsed.percent;
		}
	}
	let avgTps: number | null = null;
	if (sawTokens && sawSeconds && seconds > 0) {
		avgTps = tokens / seconds;
	} else if (tpsCount > 0) {
		avgTps = tpsTotal / tpsCount;
	}
	return {
		totalSeconds: sawSeconds ? seconds : null,
		avgTps,
		percent,
	};
}

function parseStatsLine(line: string): {
	tps: number | null;
	tokens: number | null;
	seconds: number | null;
	percent: number | null;
} {
	return {
		tps: matchNumber(line, /([\d.]+)\s*t\/s/i),
		tokens: matchNumber(line, /([\d,]+)\s*tokens/i),
		seconds: matchNumber(line, /([\d.]+)\s*s(?:ec(?:onds)?)?(?!\/)\b/i),
		percent: matchNumber(line, /([\d.]+)\s*%/),
	};
}

function matchNumber(line: string, pattern: RegExp): number | null {
	const match = pattern.exec(line);
	if (!match?.[1]) {
		return null;
	}
	const value = Number(match[1].replaceAll(",", ""));
	return Number.isFinite(value) ? value : null;
}

function contextUsedFrom(
	percent: number | null,
	contextLength: number | null,
): number | null {
	if (percent === null || contextLength === null || contextLength <= 0) {
		return null;
	}
	return Math.round((percent / 100) * contextLength);
}

function contextLengthFrom(result: Record<string, unknown>): number | null {
	if (typeof result.context_length === "number" && result.context_length > 0) {
		return result.context_length;
	}
	const model = asRecord(result.model);
	if (
		model &&
		typeof model.context_length === "number" &&
		model.context_length > 0
	) {
		return model.context_length;
	}
	return null;
}

function inferenceFrom(
	result: Record<string, unknown>,
): Record<string, unknown> | null {
	const recorded = asRecord(result.inference);
	if (recorded && Object.keys(recorded).length > 0) {
		return recorded;
	}
	const model = asRecord(result.model);
	const snapshot = model ? asRecord(model.inference) : null;
	if (snapshot && Object.keys(snapshot).length > 0) {
		return snapshot;
	}
	return recorded ?? snapshot;
}

function systemPromptFrom(result: Record<string, unknown>): string | null {
	if (typeof result.system_prompt === "string" && result.system_prompt.trim()) {
		return result.system_prompt;
	}
	const settings = asRecord(result.scenario_settings);
	if (
		settings &&
		typeof settings.system_prompt === "string" &&
		settings.system_prompt.trim()
	) {
		return settings.system_prompt;
	}
	return null;
}

function finishedIso(result: Record<string, unknown>): string | null {
	const stamp = resultMillis(result);
	if (stamp === null) {
		return null;
	}
	return new Date(stamp).toISOString();
}

function resultMillis(result: Record<string, unknown>): number | null {
	if (
		typeof result.finished_ms === "number" &&
		Number.isFinite(result.finished_ms)
	) {
		return result.finished_ms;
	}
	return parseDate(result.created) ?? parseDate(result.run_time);
}

function modelName(
	model: { displayName: string },
	result: Record<string, unknown>,
): string {
	return (
		model.displayName || text(result.display_name) || modelNameFallback(result)
	);
}

function modelDisplayName(
	result: Record<string, unknown>,
	model: unknown,
	key: string,
): string {
	const stored = asRecord(model);
	const live = stored ? text(stored.display_name) : "";
	if (live) {
		return live;
	}
	const snapshot = asRecord(result.model);
	const snapped = snapshot ? text(snapshot.display_name) : "";
	if (snapped) {
		return snapped;
	}
	return text(result.display_name) || key;
}

function modelNameFallback(result: Record<string, unknown>): string {
	const snapshot = asRecord(result.model);
	return (
		text(result.display_name) ||
		(snapshot ? text(snapshot.display_name) : "") ||
		text(result.key)
	);
}

function scenarioName(document: ScenarioDocument): string {
	if (typeof document.name === "string" && document.name.trim()) {
		return document.name.trim();
	}
	if (
		typeof document.scenario_name === "string" &&
		document.scenario_name.trim()
	) {
		return document.scenario_name.trim();
	}
	return document.scenario;
}

function storedProvider(value: unknown): string {
	return text(value) || legacyProvider;
}

function storedModel(value: unknown): string {
	return text(value) || legacyModel;
}

function comparePair(
	left: ResultIndexEvaluation,
	right: ResultIndexEvaluation,
): number {
	const provider = compareText(left.provider, right.provider);
	if (provider !== 0) {
		return provider;
	}
	return compareText(left.model, right.model);
}

function compareText(left: string, right: string): number {
	return left.localeCompare(right, undefined, { sensitivity: "base" });
}

function text(value: unknown): string {
	return typeof value === "string" ? value.trim() : "";
}

function asRecord(value: unknown): Record<string, unknown> | null {
	if (!isRecord(value)) {
		return null;
	}
	return value;
}
