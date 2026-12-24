/**
 * Read stored evaluations for the Evaluations page.
 * This read does not call a provider.
 */

import type {
	EvaluationIndex,
	EvaluationIndexPair,
	EvaluationIndexScenario,
	EvaluationReport,
	EvaluationScoreView,
	EvaluationTurnView,
} from "../../shared/types/evaluationView.js";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import { isDocumentId } from "../../shared/types/scenarioKey.js";
import { StatsScope } from "../../shared/types/stats.js";
import { getDb } from "./connection.js";
import { pickNewest } from "./current.js";
import { isRecord } from "./documents.js";
import { liveFilter } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";

const legacyProvider = "grok_api";
const legacyModel = "grok-4.3";

export async function listEvaluationIndex(): Promise<EvaluationIndex> {
	const db = await getDb();
	const scenarios = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.find({ catalog: { $ne: false } })
		.toArray();
	const byKey = new Map<string, ScenarioDocument>();
	for (const scenario of scenarios) {
		if (
			scenario.scenario &&
			scenario.active !== false &&
			!scenario.deleted_at
		) {
			byKey.set(scenario.scenario, scenario);
		}
	}
	const scores = await db
		.collection(collections.scores)
		.find(liveFilter({ scenario: { $in: [...byKey.keys()] } }), {
			projection: {
				scenario: 1,
				provider: 1,
				judge_model: 1,
				created: 1,
			},
		})
		.toArray();
	const grouped = new Map<string, EvaluationIndexScenario>();
	let newest: EvaluationIndex["newest"] = null;
	let newestMs = Number.NEGATIVE_INFINITY;
	for (const score of scores) {
		const record = asRecord(score);
		if (!record) {
			continue;
		}
		const scenarioKey = text(record.scenario);
		const scenario = byKey.get(scenarioKey);
		if (!scenario) {
			continue;
		}
		const provider = storedProvider(record.provider);
		const model = storedModel(record.judge_model);
		const created = text(record.created);
		const row = grouped.get(scenarioKey) ?? {
			id: scenario._id,
			scenario: scenarioKey,
			name: scenarioName(scenario),
			pairs: [],
		};
		const pair = row.pairs.find(
			(item) => item.provider === provider && item.model === model,
		);
		if (!pair) {
			row.pairs.push({ provider, model, created });
		} else if (created && created > pair.created) {
			pair.created = created;
		}
		grouped.set(scenarioKey, row);
		const ms = Date.parse(created);
		if (Number.isFinite(ms) && ms >= newestMs) {
			newestMs = ms;
			newest = { scenarioId: scenario._id, provider, model };
		}
	}
	const listed = [...grouped.values()];
	listed.sort((left, right) => compareText(left.name, right.name));
	for (const row of listed) {
		row.pairs.sort((left, right) => comparePair(left, right));
	}
	return { newest, scenarios: listed };
}

export async function loadEvaluationReport(
	scenarioId: string,
	provider: string,
	model: string,
): Promise<EvaluationReport | null> {
	const scenario = await findScenario(scenarioId);
	if (!scenario?.scenario) {
		return null;
	}
	const db = await getDb();
	const scenarioKey = scenario.scenario;
	const scoreDocuments = await db
		.collection(collections.scores)
		.find(liveFilter({ scenario: scenarioKey }))
		.toArray();
	const score = preferJudge(
		scoreDocuments.map(asRecord).filter(isPresent),
		provider,
		model,
		"judge_model",
	);
	if (!score) {
		return null;
	}
	const evaluationDocuments = await db
		.collection(collections.evaluations)
		.find(liveFilter({ scenario: scenarioKey }))
		.toArray();
	const evaluation = preferJudge(
		evaluationDocuments.map(asRecord).filter(isPresent),
		provider,
		model,
		"model",
	);
	const [models, stats, results] = await Promise.all([
		db
			.collection(collections.models)
			.find(
				{},
				{
					projection: {
						key: 1,
						display_name: 1,
						params: 1,
						quant: 1,
						active: 1,
					},
				},
			)
			.toArray(),
		db
			.collection(collections.stats)
			.find(liveFilter({ scope: StatsScope.Scenario, scenario: scenarioKey }))
			.toArray(),
		db
			.collection(collections.results)
			.find(liveFilter({ scenario: scenarioKey }), {
				projection: { key: 1, created: 1 },
			})
			.toArray(),
	]);
	const profiles = modelProfiles(models.map(asRecord).filter(isPresent));
	const seconds = statSeconds(stats.map(asRecord).filter(isPresent));
	const rows = scoreRows(score, profiles, seconds);
	const answered = answeredKeys(
		results.map(asRecord).filter(isPresent),
		profiles,
	);
	return {
		id: scenario._id,
		scenario: scenarioKey,
		name: scenarioName(scenario),
		provider: storedProvider(score.provider) || provider,
		model: storedModel(score.judge_model) || model,
		summary: text(score.summary),
		takeaways: stringList(score.takeaways),
		practical: stringList(score.practical),
		notes: stringList(score.notes),
		usageRequests: usageNumber(evaluation, "requests"),
		usagePromptTokens: usageNumber(evaluation, "prompt_tokens"),
		usageCompletionTokens: usageNumber(evaluation, "completion_tokens"),
		usageTokens: usageNumber(evaluation, "total_tokens"),
		stats: reportStats(rows, answered, seconds, text(score.created)),
		rows,
		messages: turnViews(evaluation),
	};
}

async function findScenario(id: string): Promise<ScenarioDocument | null> {
	const db = await getDb();
	const scenarios = db.collection<ScenarioDocument>(collections.scenarios);
	if (!isDocumentId(id)) {
		return null;
	}
	return scenarios.findOne({ _id: id });
}

function reportStats(
	rows: readonly EvaluationScoreView[],
	answered: ReadonlySet<string>,
	seconds: ReadonlyMap<string, number>,
	evaluated: string,
): EvaluationReport["stats"] {
	let scoredModels = 0;
	for (const row of rows) {
		if (answered.has(row.key)) {
			scoredModels += 1;
		}
	}
	const answeredModels = answered.size;
	const top = bestRow(rows, (row) => row.correctness);
	const fastest = bestRow(rows, (row) => row.avgTps);
	let totalSeconds: number | null = null;
	for (const row of rows) {
		const value = seconds.get(row.key);
		if (value === undefined) {
			continue;
		}
		totalSeconds = (totalSeconds ?? 0) + value;
	}
	const scored = answeredModels === 0 ? rows.length : scoredModels;
	const answeredCount = answeredModels === 0 ? rows.length : answeredModels;
	return {
		scoredModels: scored,
		answeredModels: answeredCount,
		topCorrectness: top?.correctness ?? null,
		topName: top?.displayName ?? "",
		fastestTps: fastest?.avgTps ?? null,
		fastestName: fastest?.displayName ?? "",
		totalSeconds,
		evaluated,
	};
}

function bestRow(
	rows: readonly EvaluationScoreView[],
	read: (row: EvaluationScoreView) => number | null,
): EvaluationScoreView | null {
	let best: EvaluationScoreView | null = null;
	let bestValue = Number.NEGATIVE_INFINITY;
	for (const row of rows) {
		const value = read(row);
		if (value === null || value <= bestValue) {
			continue;
		}
		best = row;
		bestValue = value;
	}
	return best;
}

function scoreRows(
	score: Record<string, unknown>,
	profiles: ReadonlyMap<string, ModelProfile>,
	seconds: ReadonlyMap<string, number>,
): EvaluationScoreView[] {
	if (!Array.isArray(score.models)) {
		return [];
	}
	const rows: EvaluationScoreView[] = [];
	for (const item of score.models) {
		if (!isRecord(item)) {
			continue;
		}
		const key = text(item.key);
		if (!key) {
			continue;
		}
		const profile = profiles.get(key);
		const spent = seconds.get(key);
		rows.push({
			key,
			displayName: profile?.displayName || key,
			subtitle: subtitle(profile, spent),
			avgTps: numberOrNull(item.avg_tps),
			correctness: numberOrNull(item.correctness),
			quality: numberOrNull(item.quality),
			taskUnderstanding: numberOrNull(item.task_understanding),
			instructionFollowing: numberOrNull(item.instruction_following),
			usefulness: numberOrNull(item.usefulness),
			faithfulness: numberOrNull(item.faithfulness),
			pros: text(item.pros),
			cons: text(item.cons),
			notes: text(item.notes),
		});
	}
	return rows;
}

function subtitle(
	profile: ModelProfile | undefined,
	seconds: number | undefined,
): string {
	const parts: string[] = [];
	if (profile?.params) {
		parts.push(profile.params);
	}
	if (profile?.quant) {
		parts.push(profile.quant);
	}
	if (seconds !== undefined) {
		parts.push(`${seconds.toFixed(1)}s`);
	}
	return parts.join(" · ");
}

function turnViews(
	evaluation: Record<string, unknown> | null,
): EvaluationTurnView[] {
	if (!evaluation || !Array.isArray(evaluation.messages)) {
		return [];
	}
	const turns: EvaluationTurnView[] = [];
	for (const message of evaluation.messages) {
		if (!isRecord(message)) {
			continue;
		}
		const content = typeof message.content === "string" ? message.content : "";
		if (!content.trim()) {
			continue;
		}
		turns.push(turnView(text(message.role) || "user", content));
	}
	return turns;
}

function turnView(role: string, content: string): EvaluationTurnView {
	const trimmed = content.trim();
	if (role === "assistant" && trimmed.startsWith("{")) {
		try {
			const parsed: unknown = JSON.parse(trimmed);
			if (isRecord(parsed)) {
				return {
					role,
					kind: "json",
					content: JSON.stringify(parsed, null, 2),
				};
			}
		} catch {
			// A reply that is not JSON stays markdown.
		}
	}
	return { role, kind: "markdown", content };
}

function usageNumber(
	evaluation: Record<string, unknown> | null,
	field: "requests" | "prompt_tokens" | "completion_tokens" | "total_tokens",
): number | null {
	if (!evaluation || !isRecord(evaluation.usage)) {
		return null;
	}
	return numberOrNull(evaluation.usage[field]);
}

interface ModelProfile {
	displayName: string;
	params: string;
	quant: string;
	active: boolean;
}

function modelProfiles(
	documents: readonly Record<string, unknown>[],
): Map<string, ModelProfile> {
	const profiles = new Map<string, ModelProfile>();
	for (const document of documents) {
		const key = text(document.key);
		if (!key) {
			continue;
		}
		profiles.set(key, {
			displayName: text(document.display_name) || key,
			params: text(document.params),
			quant: text(document.quant),
			active: document.active !== false,
		});
	}
	return profiles;
}

function answeredKeys(
	results: readonly Record<string, unknown>[],
	profiles: ReadonlyMap<string, ModelProfile>,
): Set<string> {
	const keys = new Set<string>();
	for (const result of results) {
		const key = text(result.key);
		const profile = profiles.get(key);
		if (!key || profile?.active === false) {
			continue;
		}
		keys.add(key);
	}
	return keys;
}

function statSeconds(
	documents: readonly Record<string, unknown>[],
): Map<string, number> {
	const current = pickNewest([...documents]);
	const seconds = new Map<string, number>();
	if (!current || !Array.isArray(current.models)) {
		return seconds;
	}
	for (const model of current.models) {
		if (!isRecord(model)) {
			continue;
		}
		const key = text(model.key);
		const value = numberOrNull(model.total_seconds);
		if (!key || value === null) {
			continue;
		}
		seconds.set(key, value);
	}
	return seconds;
}

function preferJudge(
	documents: readonly Record<string, unknown>[],
	provider: string,
	model: string,
	modelField: "model" | "judge_model",
): Record<string, unknown> | null {
	const wanted = documents.filter((document) => {
		const storedModel = storedModelValue(document[modelField]);
		if (storedModel !== model) {
			return false;
		}
		const stored = storedProvider(document.provider);
		return stored === provider;
	});
	return pickNewest(wanted);
}

function storedProvider(value: unknown): string {
	return text(value) || legacyProvider;
}

function storedModelValue(value: unknown): string {
	return text(value) || legacyModel;
}

function storedModel(value: unknown): string {
	return storedModelValue(value);
}

function stringList(value: unknown): string[] {
	if (!Array.isArray(value)) {
		return [];
	}
	const lines: string[] = [];
	for (const item of value) {
		if (typeof item === "string" && item.trim()) {
			lines.push(item.trim());
		}
	}
	return lines;
}

function scenarioName(document: ScenarioDocument): string {
	if (document.name.trim()) {
		return document.name.trim();
	}
	if (document.scenario_name.trim()) {
		return document.scenario_name.trim();
	}
	return document.scenario;
}

function comparePair(
	left: EvaluationIndexPair,
	right: EvaluationIndexPair,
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

function numberOrNull(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}
	return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
	if (!isRecord(value)) {
		return null;
	}
	return value;
}

function isPresent(
	value: Record<string, unknown> | null,
): value is Record<string, unknown> {
	return value !== null;
}
