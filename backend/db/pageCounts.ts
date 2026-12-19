/**
 * Counts for Results, Evaluations, and Evaluate.
 * Scenarios and models are the active lists those pages use.
 * A result counts when a result document exists for an active scenario and an active model.
 */

import type { Db } from "mongodb";
import { getDb } from "./connection.js";
import { listModelViews } from "./modelViews.js";
import { liveFilter } from "./scenarioDeletion.js";
import { listScenarioViews } from "./scenarioViews.js";
import { collections } from "./setup-indexes.js";

export interface PageCounts {
	results: number;
	evaluations: number;
	scenarios: number;
	models: number;
}

export async function loadPageCounts(): Promise<PageCounts> {
	const db = await getDb();
	const [scenarioList, modelList] = await Promise.all([
		listScenarioViews("active"),
		listModelViews("active"),
	]);
	const scenarioPaths = scenarioList.scenarios.map((item) => item.scenario);
	const modelKeys = modelList.models.map((model) => model.key);
	const results = await countResults(db, scenarioPaths, modelKeys);
	const evaluations = await countEvaluations(db, scenarioPaths);
	return {
		results,
		evaluations,
		scenarios: scenarioList.scenarios.length,
		models: modelList.models.length,
	};
}

async function countResults(
	db: Db,
	scenarioPaths: string[],
	modelKeys: string[],
): Promise<number> {
	if (scenarioPaths.length === 0 || modelKeys.length === 0) {
		return 0;
	}
	const count = await db.collection(collections.results).countDocuments(
		liveFilter({
			scenario: { $in: scenarioPaths },
			key: { $in: modelKeys },
		}),
	);
	return count;
}

async function countEvaluations(
	db: Db,
	scenarioPaths: string[],
): Promise<number> {
	if (scenarioPaths.length === 0) {
		return 0;
	}
	const count = await db
		.collection(collections.evaluations)
		.countDocuments(liveFilter({ scenario: { $in: scenarioPaths } }));
	return count;
}
