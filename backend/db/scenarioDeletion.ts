/**
 * Mark, restore, and purge scenario documents.
 *
 * A delete records `deleted_at` on the scenario and on the results,
 * evaluations, scores, and scenario stats that share its id.
 * It does not remove those documents. Reads that serve the app use
 * `liveFilter` and skip a document that already has the mark.
 * Question files stay on disk. A purged scenario path is remembered
 * so `pnpm scenarios` does not insert it again.
 */

import { MetaName } from "../../shared/types/meta.js";
import type { PurgeScope } from "../../shared/types/scenarioView.js";
import { assertWorkflowIdle } from "../services/process/busy.js";
import { getDb } from "./connection.js";
import { replaceNamed } from "./documentId.js";
import { ensureSettingsDocument } from "./settings/store.js";
import { collections } from "./setup-indexes.js";

const notDeleted = {
	$or: [
		{ deleted_at: { $exists: false } },
		{ deleted_at: null },
		{ deleted_at: "" },
	],
};

/** Match stored documents that are not marked for deletion. */
export function liveFilter(
	filter: Record<string, unknown>,
): Record<string, unknown> {
	return { $and: [filter, notDeleted] };
}

const purgedName = MetaName.PurgedScenarios;

const markedCollections = [
	collections.scenarios,
	collections.results,
	collections.evaluations,
	collections.scores,
	collections.stats,
] as const;

export async function retentionDays(): Promise<number> {
	const settings = await ensureSettingsDocument();
	return settings.deletion.retentionDays;
}

export async function countMarkedDocuments(): Promise<number> {
	const db = await getDb();
	let count = 0;
	for (const name of markedCollections) {
		const marked = await db.collection(name).countDocuments(markedQuery());
		count += marked;
	}
	return count;
}

export async function scenarioMarkedForDeletion(
	scenarioId: string,
): Promise<boolean> {
	const marked = await markedScenarioIds();
	return marked.has(scenarioId);
}

export async function markedScenarioIds(): Promise<Set<string>> {
	const db = await getDb();
	const documents = await db
		.collection(collections.scenarios)
		.find({}, { projection: { scenario: 1, deleted_at: 1, catalog: 1 } })
		.toArray();
	const grouped = new Map<string, { live: number; stored: number }>();
	for (const document of documents) {
		const scenario = text(document.scenario);
		if (!scenario || document.catalog === false) {
			continue;
		}
		const current = grouped.get(scenario) ?? { live: 0, stored: 0 };
		current.stored += 1;
		if (!deletedAt(document.deleted_at)) {
			current.live += 1;
		}
		grouped.set(scenario, current);
	}
	const marked = new Set<string>();
	for (const [scenario, counts] of grouped) {
		if (counts.stored > 0 && counts.live === 0) {
			marked.add(scenario);
		}
	}
	return marked;
}

export async function markScenario(scenarioId: string): Promise<boolean> {
	await assertWorkflowIdle();
	const db = await getDb();
	const scenarios = db.collection(collections.scenarios);
	const existing = await scenarios.findOne(
		{ scenario: scenarioId, catalog: { $ne: false } },
		{ projection: { _id: 1 } },
	);
	if (!existing) {
		return false;
	}
	const stamp = new Date().toISOString();
	for (const name of markedCollections) {
		await db.collection(name).updateMany(unmarkedQuery(scenarioId), {
			$set: { deleted_at: stamp },
		});
	}
	return true;
}

export async function restoreScenario(scenarioId: string): Promise<boolean> {
	await assertWorkflowIdle();
	const db = await getDb();
	const scenarios = db.collection(collections.scenarios);
	const existing = await scenarios.findOne(
		{ scenario: scenarioId },
		{ projection: { _id: 1 } },
	);
	if (!existing) {
		return false;
	}
	for (const name of markedCollections) {
		await db.collection(name).updateMany(markedScenarioQuery(scenarioId), {
			$unset: { deleted_at: "" },
		});
	}
	return true;
}

export async function purgeMarked(
	scope: PurgeScope,
): Promise<{ removed: number }> {
	await assertWorkflowIdle();
	const db = await getDb();
	const days = await retentionDays();
	const filter = purgeFilter(scope, days);
	const scenarioIds = stringIds(
		await db.collection(collections.scenarios).distinct("scenario", filter),
	);
	const keysByScenario = new Map<string, Set<string>>();
	for (const id of scenarioIds) {
		keysByScenario.set(id, await modelKeysOnScenario(db, id, filter));
	}
	let removed = 0;
	for (const name of markedCollections) {
		const result = await db.collection(name).deleteMany(filter);
		removed += result.deletedCount;
	}
	const purged = await loadPurgedScenarioIds();
	const finished: string[] = [];
	let changed = false;
	for (const id of scenarioIds) {
		const left = await db
			.collection(collections.scenarios)
			.countDocuments({ scenario: id });
		if (left !== 0) {
			continue;
		}
		finished.push(id);
		if (!purged.has(id)) {
			purged.add(id);
			changed = true;
		}
	}
	if (changed) {
		await storePurgedScenarioIds(purged);
	}
	if (finished.length > 0) {
		await detachRootStats(db, new Set(finished));
		const keys = new Set<string>();
		for (const id of finished) {
			const found = keysByScenario.get(id);
			if (!found) {
				continue;
			}
			for (const key of found) {
				keys.add(key);
			}
		}
		removed += await removeOrphanInactiveModels(db, keys);
	}
	return { removed };
}

export async function loadPurgedScenarioIds(): Promise<Set<string>> {
	const db = await getDb();
	const document = await db.collection(collections.meta).findOne({
		name: purgedName,
	});
	const ids = new Set<string>();
	if (!document || !Array.isArray(document.ids)) {
		return ids;
	}
	for (const id of document.ids) {
		if (typeof id === "string" && id) {
			ids.add(id);
		}
	}
	return ids;
}

async function storePurgedScenarioIds(ids: Set<string>): Promise<void> {
	const db = await getDb();
	const sorted = [...ids].sort((left, right) => compareText(left, right));
	await replaceNamed(db.collection(collections.meta), purgedName, {
		ids: sorted,
	});
}

function purgeFilter(scope: PurgeScope, days: number): Record<string, unknown> {
	if (scope === "all") {
		return markedQuery();
	}
	const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
	return {
		deleted_at: { $type: "string", $gt: "", $lte: cutoff.toISOString() },
	};
}

function markedQuery(): Record<string, unknown> {
	return { deleted_at: { $type: "string", $gt: "" } };
}

function unmarkedQuery(scenarioId: string): Record<string, unknown> {
	return liveFilter({ scenario: scenarioId });
}

function markedScenarioQuery(scenarioId: string): Record<string, unknown> {
	return {
		scenario: scenarioId,
		deleted_at: { $type: "string", $gt: "" },
	};
}

function deletedAt(value: unknown): string | null {
	if (typeof value === "string" && value) {
		return value;
	}
	return null;
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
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

type Database = Awaited<ReturnType<typeof getDb>>;

function stringIds(values: readonly unknown[]): string[] {
	const ids: string[] = [];
	for (const value of values) {
		if (typeof value === "string" && value) {
			ids.push(value);
		}
	}
	return ids;
}

async function modelKeysOnScenario(
	db: Database,
	scenarioId: string,
	filter: Record<string, unknown>,
): Promise<Set<string>> {
	const keys = new Set<string>();
	const scoped = { $and: [{ scenario: scenarioId }, filter] };
	const results = await db
		.collection(collections.results)
		.find(scoped, { projection: { key: 1 } })
		.toArray();
	for (const document of results) {
		addKey(keys, document.key);
	}
	const scores = await db
		.collection(collections.scores)
		.find(scoped, { projection: { models: 1 } })
		.toArray();
	for (const document of scores) {
		addModelKeys(keys, document.models);
	}
	const evaluations = await db
		.collection(collections.evaluations)
		.find(scoped, { projection: { evaluated_keys: 1, results: 1 } })
		.toArray();
	for (const document of evaluations) {
		if (Array.isArray(document.evaluated_keys)) {
			for (const key of document.evaluated_keys) {
				addKey(keys, key);
			}
		}
		addResultKeys(keys, document.results);
	}
	const scenarios = await db
		.collection(collections.scenarios)
		.find(scoped, { projection: { historic_models: 1 } })
		.toArray();
	for (const document of scenarios) {
		addModelKeys(keys, document.historic_models);
	}
	const stats = await db
		.collection(collections.stats)
		.find(scoped, { projection: { models: 1 } })
		.toArray();
	for (const document of stats) {
		addModelKeys(keys, document.models);
	}
	return keys;
}

async function detachRootStats(db: Database, ids: Set<string>): Promise<void> {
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
			if (!row || typeof row !== "object" || !Array.isArray(row.scenarios)) {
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

async function removeOrphanInactiveModels(
	db: Database,
	keys: Set<string>,
): Promise<number> {
	let removed = 0;
	for (const key of keys) {
		if (await modelKeyStillUsed(db, key)) {
			continue;
		}
		const result = await db
			.collection(collections.models)
			.deleteOne({ key, active: false });
		removed += result.deletedCount;
	}
	return removed;
}

async function modelKeyStillUsed(db: Database, key: string): Promise<boolean> {
	const projection = { projection: { _id: 1 } };
	const found = await Promise.all([
		db.collection(collections.results).findOne({ key }, projection),
		db
			.collection(collections.scores)
			.findOne({ "models.key": key }, projection),
		db.collection(collections.evaluations).findOne(
			{
				$or: [{ evaluated_keys: key }, { "results.key": key }],
			},
			projection,
		),
		db
			.collection(collections.scenarios)
			.findOne({ "historic_models.key": key }, projection),
		db.collection(collections.stats).findOne({ "models.key": key }, projection),
	]);
	return found.some((document) => document !== null);
}

function addModelKeys(keys: Set<string>, models: unknown): void {
	if (!Array.isArray(models)) {
		return;
	}
	for (const row of models) {
		if (row && typeof row === "object" && "key" in row) {
			addKey(keys, row.key);
		}
	}
}

function addResultKeys(keys: Set<string>, results: unknown): void {
	if (!Array.isArray(results)) {
		return;
	}
	for (const ref of results) {
		if (ref && typeof ref === "object" && "key" in ref) {
			addKey(keys, ref.key);
		}
	}
}

function addKey(keys: Set<string>, value: unknown): void {
	if (typeof value === "string" && value) {
		keys.add(value);
	}
}
