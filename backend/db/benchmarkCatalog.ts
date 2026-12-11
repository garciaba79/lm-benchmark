/**
 * Read the Benchmark page catalog.
 * This read does not call LM Studio.
 * A result counts when it belongs to the current scenario copy.
 */

import type {
	BenchmarkCatalog,
	BenchmarkModelRow,
	BenchmarkScenarioRow,
} from "../../shared/types/benchmarkView.js";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import { getDb } from "./connection.js";
import { versionMillis } from "./current.js";
import { listModelViews } from "./modelViews.js";
import { liveFilter } from "./scenarioDeletion.js";
import { resultMatchesScenarioCopy } from "./scenarioStorage.js";
import { listScenarioViews } from "./scenarioViews.js";
import { collections } from "./setup-indexes.js";

export async function loadBenchmarkCatalog(): Promise<BenchmarkCatalog> {
	const [scenarioList, modelList] = await Promise.all([
		listScenarioViews("active"),
		listModelViews("active"),
	]);
	const coverage = await loadCoverage(
		scenarioList.scenarios.map((item) => item.id),
	);
	const scenarios: BenchmarkScenarioRow[] = [];
	for (const item of scenarioList.scenarios) {
		const run = coverage.get(item.id);
		scenarios.push({
			id: item.id,
			scenario: item.scenario,
			name: item.name,
			description: item.description,
			version: item.version,
			hasResult: run?.hasResult ?? false,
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

async function loadCoverage(
	ids: readonly string[],
): Promise<Map<string, { hasResult: boolean; lastRun: string | null }>> {
	const coverage = new Map<
		string,
		{ hasResult: boolean; lastRun: string | null }
	>();
	if (ids.length === 0) {
		return coverage;
	}
	const db = await getDb();
	const documents = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.find({ _id: { $in: [...ids] } })
		.toArray();
	const paths: string[] = [];
	for (const document of documents) {
		if (document.scenario && !paths.includes(document.scenario)) {
			paths.push(document.scenario);
		}
	}
	const results =
		paths.length === 0
			? []
			: await db
					.collection(collections.results)
					.find(liveFilter({ scenario: { $in: paths } }), {
						projection: {
							scenario: 1,
							created: 1,
							last_run: 1,
							run_time: 1,
							finished_ms: 1,
							scenario_version: 1,
							questions: 1,
							system_prompt: 1,
							inference: 1,
						},
					})
					.toArray();
	const byScenario = new Map<string, Record<string, unknown>[]>();
	for (const result of results) {
		const scenario = typeof result.scenario === "string" ? result.scenario : "";
		if (!scenario) {
			continue;
		}
		const group = byScenario.get(scenario) ?? [];
		group.push(result as Record<string, unknown>);
		byScenario.set(scenario, group);
	}
	for (const document of documents) {
		const matches = byScenario.get(document.scenario) ?? [];
		let newest: Record<string, unknown> | null = null;
		for (const result of matches) {
			const record = result as Record<string, unknown>;
			const copy = document as unknown as Record<string, unknown>;
			if (!resultMatchesScenarioCopy(record, copy, document.scenario)) {
				continue;
			}
			if (!newest || versionMillis(record) >= versionMillis(newest)) {
				newest = record;
			}
		}
		coverage.set(document._id, {
			hasResult: newest !== null,
			lastRun: newest ? resultStamp(newest) : null,
		});
	}
	return coverage;
}

function resultStamp(result: Record<string, unknown>): string | null {
	if (typeof result.created === "string" && result.created.trim()) {
		return result.created.trim();
	}
	if (typeof result.run_time === "string" && result.run_time.trim()) {
		return result.run_time.trim();
	}
	if (
		typeof result.finished_ms === "number" &&
		Number.isFinite(result.finished_ms)
	) {
		return new Date(result.finished_ms).toISOString();
	}
	return null;
}
