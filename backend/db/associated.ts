/**
 * Hard-deletes and the stats updates that follow them.
 *
 * A result delete removes that result, that model's evaluation coverage,
 * that model's score row, the result pin, and that model's scenario stats.
 * Root stats drop the scenario from that model. An evaluation delete removes
 * the conversation and its score table. Results stay.
 */

import { pinRefKey } from "../../shared/types/pin.js";
import { getDb } from "./connection.js";
import { isRecord } from "./documents.js";
import { collections } from "./setup-indexes.js";

type Database = Awaited<ReturnType<typeof getDb>>;

export async function deleteResult(
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	const db = await getDb();
	await db.collection(collections.results).deleteMany({
		scenario: scenarioId,
		key: modelKey,
	});
	await stripCoverage(db, scenarioId, modelKey);
	await removeModelStats(db, scenarioId, modelKey);
	await db.collection(collections.pins).deleteMany({
		$or: [
			{
				kind: "result",
				"ref.scenario": scenarioId,
				"ref.key": modelKey,
			},
			{ refKey: pinRefKey("result", { scenario: scenarioId, key: modelKey }) },
		],
	});
}

/**
 * Removes one benchmarked model from the evaluation and the score table.
 * The result document is left in place. Call this after the new result is stored.
 */
export async function clearModelCoverage(
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	const db = await getDb();
	await stripCoverage(db, scenarioId, modelKey);
}

async function stripCoverage(
	db: Database,
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	await stripModelFromEvaluations(db, scenarioId, modelKey);
	await stripModelFromScores(db, scenarioId, modelKey);
}

/** Hard-deletes every result for one scenario and clears that coverage. */
export async function deleteScenarioResults(scenarioId: string): Promise<void> {
	const db = await getDb();
	const documents = await db
		.collection(collections.results)
		.find({ scenario: scenarioId }, { projection: { key: 1 } })
		.toArray();
	const keys = new Set<string>();
	for (const document of documents) {
		if (typeof document.key === "string" && document.key.trim()) {
			keys.add(document.key.trim());
		}
	}
	for (const key of keys) {
		await deleteResult(scenarioId, key);
	}
}

export async function deleteEvaluation(
	scenarioId: string,
	provider: string,
	judgeModel: string,
): Promise<void> {
	const db = await getDb();
	const evaluationFilter = identityFilter(
		scenarioId,
		"model",
		judgeModel,
		provider,
	);
	const scoreFilter = identityFilter(
		scenarioId,
		"judge_model",
		judgeModel,
		provider,
	);
	await db.collection(collections.evaluations).deleteMany(evaluationFilter);
	await db.collection(collections.scores).deleteMany(scoreFilter);
	await db.collection(collections.pins).deleteMany({
		$or: [
			{
				kind: "evaluation",
				"ref.scenario": scenarioId,
				"ref.provider": provider,
				"ref.model": judgeModel,
			},
			{
				refKey: pinRefKey("evaluation", {
					scenario: scenarioId,
					provider,
					model: judgeModel,
				}),
			},
		],
	});
}

/** Removes every evaluation and score table for one scenario. Results stay. */
export async function deleteScenarioEvaluations(
	scenarioId: string,
): Promise<void> {
	const db = await getDb();
	await db.collection(collections.evaluations).deleteMany({
		scenario: scenarioId,
	});
	await db.collection(collections.scores).deleteMany({
		scenario: scenarioId,
	});
	await db.collection(collections.pins).deleteMany({
		kind: "evaluation",
		"ref.scenario": scenarioId,
	});
}

export async function wipeScenarioContent(scenarioId: string): Promise<void> {
	const db = await getDb();
	await deleteScenarioRecords(db, scenarioId, false);
	await detachRootStats(db, new Set([scenarioId]));
}

export async function removeScenarioData(
	scenarioId: string,
	includeOverrides: boolean,
): Promise<void> {
	const db = await getDb();
	await deleteScenarioRecords(db, scenarioId, includeOverrides);
}

async function deleteScenarioRecords(
	db: Database,
	scenarioId: string,
	includeOverrides: boolean,
): Promise<void> {
	const filter = { scenario: scenarioId };
	const names = [
		collections.results,
		collections.evaluations,
		collections.scores,
	];
	for (const name of names) {
		await db.collection(name).deleteMany(filter);
	}
	if (includeOverrides) {
		await db.collection(collections.inferenceOverrides).deleteMany(filter);
	}
	await db.collection(collections.stats).deleteMany({
		scenario: scenarioId,
		scope: { $ne: "root" },
	});
	await db.collection(collections.pins).deleteMany({
		$or: [{ "ref.scenario": scenarioId }, { scenario: scenarioId }],
	});
}

export async function detachRootStats(
	db: Database,
	ids: Set<string>,
): Promise<void> {
	const documents = await db
		.collection(collections.stats)
		.find({ scope: "root" })
		.toArray();
	for (const document of documents) {
		if (!Array.isArray(document.models)) {
			continue;
		}
		let changed = false;
		const models = [];
		for (const row of document.models) {
			if (!isRecord(row) || !Array.isArray(row.scenarios)) {
				models.push(row);
				continue;
			}
			const scenarios = row.scenarios.filter(
				(id: unknown) => typeof id !== "string" || !ids.has(id),
			);
			if (scenarios.length === row.scenarios.length) {
				models.push(row);
				continue;
			}
			changed = true;
			if (scenarios.length === 0) {
				continue;
			}
			models.push({ ...row, scenarios });
		}
		if (changed) {
			await db
				.collection(collections.stats)
				.updateOne({ _id: document._id }, { $set: { models } });
		}
	}
}

async function stripModelFromEvaluations(
	db: Database,
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	const documents = await db
		.collection(collections.evaluations)
		.find({ scenario: scenarioId })
		.toArray();
	for (const document of documents) {
		const keys = stringList(document.evaluated_keys).filter(
			(key) => key !== modelKey,
		);
		const results = recordList(document.results).filter(
			(link) => link.key !== modelKey,
		);
		const hadKey =
			stringList(document.evaluated_keys).length !== keys.length ||
			recordList(document.results).length !== results.length;
		if (!hadKey) {
			continue;
		}
		if (keys.length === 0 && results.length === 0) {
			await deleteEvaluation(
				scenarioId,
				text(document.provider),
				text(document.model),
			);
			continue;
		}
		await db
			.collection(collections.evaluations)
			.updateOne(
				{ _id: document._id },
				{ $set: { evaluated_keys: keys, results } },
			);
	}
}

async function stripModelFromScores(
	db: Database,
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	const documents = await db
		.collection(collections.scores)
		.find({ scenario: scenarioId })
		.toArray();
	for (const document of documents) {
		const models = recordList(document.models).filter(
			(row) => row.key !== modelKey,
		);
		const results = recordList(document.results).filter(
			(link) => link.key !== modelKey,
		);
		const hadKey =
			recordList(document.models).length !== models.length ||
			recordList(document.results).length !== results.length;
		if (!hadKey) {
			continue;
		}
		if (models.length === 0 && results.length === 0) {
			await db.collection(collections.scores).deleteOne({ _id: document._id });
			continue;
		}
		await db
			.collection(collections.scores)
			.updateOne({ _id: document._id }, { $set: { models, results } });
	}
}

async function removeModelStats(
	db: Database,
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	const documents = await db
		.collection(collections.stats)
		.find({ scope: "scenario", scenario: scenarioId })
		.toArray();
	for (const document of documents) {
		if (!Array.isArray(document.models)) {
			continue;
		}
		const models = document.models.filter(
			(row: unknown) => !isRecord(row) || row.key !== modelKey,
		);
		if (models.length === document.models.length) {
			continue;
		}
		if (models.length === 0) {
			await db.collection(collections.stats).deleteOne({ _id: document._id });
			continue;
		}
		await db
			.collection(collections.stats)
			.updateOne({ _id: document._id }, { $set: { models } });
	}
	await detachModelScenario(db, scenarioId, modelKey);
}

async function detachModelScenario(
	db: Database,
	scenarioId: string,
	modelKey: string,
): Promise<void> {
	const documents = await db
		.collection(collections.stats)
		.find({ scope: "root" })
		.toArray();
	for (const document of documents) {
		if (!Array.isArray(document.models)) {
			continue;
		}
		let changed = false;
		const models = [];
		for (const row of document.models) {
			if (
				!isRecord(row) ||
				row.key !== modelKey ||
				!Array.isArray(row.scenarios)
			) {
				models.push(row);
				continue;
			}
			const scenarios = row.scenarios.filter(
				(id: unknown) => id !== scenarioId,
			);
			if (scenarios.length === row.scenarios.length) {
				models.push(row);
				continue;
			}
			changed = true;
			if (scenarios.length === 0) {
				continue;
			}
			models.push({ ...row, scenarios });
		}
		if (changed) {
			await db
				.collection(collections.stats)
				.updateOne({ _id: document._id }, { $set: { models } });
		}
	}
}

function identityFilter(
	scenarioId: string,
	modelField: "model" | "judge_model",
	judgeModel: string,
	provider: string,
): Record<string, unknown> {
	return {
		scenario: scenarioId,
		[modelField]: judgeModel,
		$or: [
			{ provider },
			{ provider: { $exists: false } },
			{ provider: null },
			{ provider: "" },
		],
	};
}

function stringList(value: unknown): string[] {
	if (!Array.isArray(value)) {
		return [];
	}
	return value.filter((item): item is string => typeof item === "string");
}

function recordList(value: unknown): Record<string, unknown>[] {
	if (!Array.isArray(value)) {
		return [];
	}
	return value.filter(isRecord);
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
}
