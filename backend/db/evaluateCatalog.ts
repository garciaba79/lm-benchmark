/**
 * Read the Evaluate page catalog.
 * This read does not call LM Studio or a cloud provider.
 * A model counts when its key is on the score table or in evaluated_keys.
 * A result link for an older result does not count.
 * A missing result link does not hide that key.
 */

import type {
	EvaluateCatalog,
	EvaluateModelRow,
	EvaluateScenarioRow,
} from "../../shared/types/evaluateView.js";
import { getDb } from "./connection.js";
import { pickNewest } from "./current.js";
import { isRecord } from "./documents.js";
import { listModelViews } from "./modelViews.js";
import { liveFilter } from "./scenarioDeletion.js";
import { listScenarioViews } from "./scenarioViews.js";
import { collections } from "./setup-indexes.js";

const legacyProvider = "grok_api";
const legacyModel = "grok-4.3";

export async function loadEvaluateCatalog(
	provider: string,
	model: string,
): Promise<EvaluateCatalog> {
	const [scenarioList, modelList] = await Promise.all([
		listScenarioViews("active"),
		listModelViews("active"),
	]);
	const paths = scenarioList.scenarios.map((item) => item.scenario);
	const coverage = await loadCoverage(paths, provider, model);
	const scenarios: EvaluateScenarioRow[] = [];
	for (const item of scenarioList.scenarios) {
		const row = coverage.get(item.scenario);
		scenarios.push({
			id: item.id,
			scenario: item.scenario,
			name: item.name,
			description: item.description,
			resultModelKeys: row?.resultModelKeys ?? [],
			currentScoreKeys: row?.currentScoreKeys ?? [],
			storedScoreCount: row?.storedScoreCount ?? 0,
			lastEvaluated: row?.lastEvaluated ?? null,
		});
	}
	const models: EvaluateModelRow[] = [];
	for (const item of modelList.models) {
		models.push({
			id: item.id,
			key: item.key,
			displayName: item.displayName?.trim() ? item.displayName : item.key,
		});
	}
	return { provider, model, scenarios, models };
}

interface ScenarioCoverage {
	resultModelKeys: string[];
	currentScoreKeys: string[];
	storedScoreCount: number;
	lastEvaluated: string | null;
}

async function loadCoverage(
	paths: readonly string[],
	provider: string,
	model: string,
): Promise<Map<string, ScenarioCoverage>> {
	const coverage = new Map<string, ScenarioCoverage>();
	if (paths.length === 0) {
		return coverage;
	}
	const db = await getDb();
	const [results, scores, evaluations] = await Promise.all([
		db
			.collection(collections.results)
			.find(liveFilter({ scenario: { $in: [...paths] } }), {
				projection: { scenario: 1, key: 1, created: 1 },
			})
			.toArray(),
		db
			.collection(collections.scores)
			.find(liveFilter({ scenario: { $in: [...paths] } }))
			.toArray(),
		db
			.collection(collections.evaluations)
			.find(liveFilter({ scenario: { $in: [...paths] } }), {
				projection: {
					scenario: 1,
					provider: 1,
					model: 1,
					created: 1,
					evaluated_keys: 1,
				},
			})
			.toArray(),
	]);
	const newestCreated = newestResultCreated(
		results.map(asRecord).filter(isPresent),
	);
	const resultKeys = keysByScenario(results.map(asRecord).filter(isPresent));
	const scoresByScenario = groupRecords(scores);
	const evaluationsByScenario = groupRecords(evaluations);
	for (const path of paths) {
		const chosen = preferJudge(
			scoresByScenario.get(path) ?? [],
			provider,
			model,
			"judge_model",
		);
		const evaluation = preferJudge(
			evaluationsByScenario.get(path) ?? [],
			provider,
			model,
			"model",
		);
		const created = newestCreated.get(path) ?? new Map<string, string>();
		coverage.set(path, {
			resultModelKeys: [...(resultKeys.get(path) ?? [])],
			currentScoreKeys: selectCoveredKeys(path, chosen, evaluation, created),
			storedScoreCount: chosen ? scoreRowCount(chosen) : 0,
			lastEvaluated: text(chosen?.created) || text(evaluation?.created) || null,
		});
	}
	return coverage;
}

function groupRecords(
	values: readonly unknown[],
): Map<string, Record<string, unknown>[]> {
	const grouped = new Map<string, Record<string, unknown>[]>();
	for (const value of values) {
		const record = asRecord(value);
		if (!record) {
			continue;
		}
		const scenario = text(record.scenario);
		if (!scenario) {
			continue;
		}
		const group = grouped.get(scenario) ?? [];
		group.push(record);
		grouped.set(scenario, group);
	}
	return grouped;
}

// A named key with no result link still counts. A link counts only when it
// matches the newest result for that model.
export function selectCoveredKeys(
	scenario: string,
	score: Record<string, unknown> | null,
	evaluation: Record<string, unknown> | null,
	newestCreated: ReadonlyMap<string, string>,
): string[] {
	const named = new Set<string>();
	addModelKeys(named, score?.models);
	addModelKeys(named, evaluation?.evaluated_keys);
	const links = new Map<string, string>();
	if (score && Array.isArray(score.results)) {
		for (const link of score.results) {
			if (!isRecord(link) || link.scenario !== scenario) {
				continue;
			}
			const key = text(link.key);
			const created = text(link.created);
			if (key && created) {
				links.set(key, created);
			}
		}
	}
	const covered: string[] = [];
	const seen = new Set<string>([...named, ...links.keys()]);
	for (const key of seen) {
		const linked = links.get(key);
		if (linked) {
			if (newestCreated.get(key) === linked) {
				covered.push(key);
			}
			continue;
		}
		covered.push(key);
	}
	return covered;
}

function addModelKeys(keys: Set<string>, value: unknown): void {
	if (!Array.isArray(value)) {
		return;
	}
	for (const item of value) {
		if (typeof item === "string") {
			if (item) {
				keys.add(item);
			}
			continue;
		}
		if (!isRecord(item)) {
			continue;
		}
		const key = text(item.key);
		if (key) {
			keys.add(key);
		}
	}
}

function scoreRowCount(score: Record<string, unknown>): number {
	if (!Array.isArray(score.models)) {
		return 0;
	}
	let count = 0;
	for (const model of score.models) {
		if (isRecord(model) && text(model.key)) {
			count += 1;
		}
	}
	return count;
}

function preferJudge(
	documents: readonly Record<string, unknown>[],
	provider: string,
	model: string,
	modelField: "judge_model" | "model",
): Record<string, unknown> | null {
	const wanted = documents.filter((document) => {
		const storedModel =
			text(document[modelField]) ||
			(modelField === "judge_model" ? legacyModel : "");
		const storedProvider = text(document.provider) || legacyProvider;
		return storedModel === model && storedProvider === provider;
	});
	return pickNewest(wanted);
}

function newestResultCreated(
	results: readonly Record<string, unknown>[],
): Map<string, Map<string, string>> {
	const grouped = new Map<string, Record<string, unknown>[]>();
	for (const result of results) {
		const scenario = text(result.scenario);
		const key = text(result.key);
		if (!scenario || !key) {
			continue;
		}
		const rows = grouped.get(`${scenario}\n${key}`) ?? [];
		rows.push(result);
		grouped.set(`${scenario}\n${key}`, rows);
	}
	const created = new Map<string, Map<string, string>>();
	for (const [id, rows] of grouped) {
		const newest = pickNewest(rows);
		const stamp = newest ? text(newest.created) : "";
		if (!stamp) {
			continue;
		}
		const split = id.indexOf("\n");
		const scenario = id.slice(0, split);
		const key = id.slice(split + 1);
		const keys = created.get(scenario) ?? new Map<string, string>();
		keys.set(key, stamp);
		created.set(scenario, keys);
	}
	return created;
}

function keysByScenario(
	results: readonly Record<string, unknown>[],
): Map<string, Set<string>> {
	const grouped = new Map<string, Set<string>>();
	for (const result of results) {
		const scenario = text(result.scenario);
		const key = text(result.key);
		if (!scenario || !key) {
			continue;
		}
		const keys = grouped.get(scenario) ?? new Set<string>();
		keys.add(key);
		grouped.set(scenario, keys);
	}
	return grouped;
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

function text(value: unknown): string {
	return typeof value === "string" ? value.trim() : "";
}
