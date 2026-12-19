/**
 * Read the Benchmark page catalog.
 * This read does not call LM Studio.
 * A result counts when a result document exists for that scenario and model.
 */

import type {
	BenchmarkCatalog,
	BenchmarkModelRow,
	BenchmarkScenarioRow,
} from "../../shared/types/benchmarkView.js";
import { getDb } from "./connection.js";
import { listModelViews } from "./modelViews.js";
import { liveFilter } from "./scenarioDeletion.js";
import { listScenarioViews } from "./scenarioViews.js";
import { collections } from "./setup-indexes.js";

export async function loadBenchmarkCatalog(): Promise<BenchmarkCatalog> {
	const [scenarioList, modelList] = await Promise.all([
		listScenarioViews("active"),
		listModelViews("active"),
	]);
	const coverage = await loadCoverage(
		scenarioList.scenarios.map((item) => item.scenario),
	);
	const scenarios: BenchmarkScenarioRow[] = [];
	for (const item of scenarioList.scenarios) {
		const run = coverage.get(item.scenario);
		scenarios.push({
			id: item.id,
			scenario: item.scenario,
			name: item.name,
			description: item.description,
			resultModelKeys: run?.keys ?? [],
			lastRun: run?.lastRun ?? null,
		});
	}
	const models: BenchmarkModelRow[] = [];
	for (const model of modelList.models) {
		const displayName = model.displayName?.trim()
			? model.displayName
			: model.key;
		models.push({
			id: model.id,
			key: model.key,
			displayName,
		});
	}
	return { scenarios, models };
}

type Coverage = {
	keys: string[];
	lastRun: string | null;
};

async function loadCoverage(
	paths: readonly string[],
): Promise<Map<string, Coverage>> {
	const coverage = new Map<string, Coverage>();
	if (paths.length === 0) {
		return coverage;
	}
	const db = await getDb();
	const results = await db
		.collection(collections.results)
		.find(liveFilter({ scenario: { $in: [...paths] } }), {
			projection: {
				scenario: 1,
				key: 1,
				created: 1,
				run_time: 1,
				finished_ms: 1,
			},
		})
		.toArray();
	const grouped = new Map<
		string,
		{ keys: Set<string>; lastMs: number; lastRun: string | null }
	>();
	for (const result of results) {
		const scenario = typeof result.scenario === "string" ? result.scenario : "";
		const key = typeof result.key === "string" ? result.key.trim() : "";
		if (!scenario || !key) {
			continue;
		}
		const group = grouped.get(scenario) ?? {
			keys: new Set<string>(),
			lastMs: Number.NEGATIVE_INFINITY,
			lastRun: null,
		};
		group.keys.add(key);
		const stamp = resultStamp(result);
		if (stamp && stamp.ms >= group.lastMs) {
			group.lastMs = stamp.ms;
			group.lastRun = stamp.text;
		}
		grouped.set(scenario, group);
	}
	for (const [scenario, group] of grouped) {
		coverage.set(scenario, {
			keys: [...group.keys],
			lastRun: group.lastRun,
		});
	}
	return coverage;
}

function resultStamp(
	result: Record<string, unknown>,
): { ms: number; text: string } | null {
	if (typeof result.created === "string" && result.created.trim()) {
		const text = result.created.trim();
		const ms = Date.parse(text);
		if (Number.isFinite(ms)) {
			return { ms, text };
		}
	}
	if (typeof result.run_time === "string" && result.run_time.trim()) {
		const text = result.run_time.trim();
		const ms = Date.parse(text);
		if (Number.isFinite(ms)) {
			return { ms, text };
		}
	}
	if (
		typeof result.finished_ms === "number" &&
		Number.isFinite(result.finished_ms)
	) {
		return {
			ms: result.finished_ms,
			text: new Date(result.finished_ms).toISOString(),
		};
	}
	return null;
}
