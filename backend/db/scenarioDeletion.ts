/**
 * Mark, restore, and purge scenario documents.
 *
 * Marking sets `deleted_at` on the scenario document and hard-deletes
 * its results, evaluations, scores, scenario stats, inference overrides,
 * and pins. Restore clears `deleted_at` and does not bring that data back.
 * The questions are fields on the scenario document. This module does not
 * change folders under `scenarios/` or `results/`. A purged id is remembered
 * so `pnpm scenarios` does not insert that folder again.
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
const inferenceOverrides = "inference_overrides";
const pins = "pins";

export async function retentionDays(): Promise<number> {
	const settings = await ensureSettingsDocument();
	return settings.deletion.retentionDays;
}

export async function countMarkedDocuments(): Promise<number> {
	const db = await getDb();
	return db.collection(collections.scenarios).countDocuments(markedQuery());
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
	await scenarios.updateMany(unmarkedQuery(scenarioId), {
		$set: { deleted_at: stamp },
	});
	await deleteScenarioData(db, scenarioId);
	await detachRootStats(db, new Set([scenarioId]));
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
	await scenarios.updateMany(markedScenarioQuery(scenarioId), {
		$unset: { deleted_at: "" },
	});
	return true;
}

export async function purgeMarked(
	scope: PurgeScope,
): Promise<{ removed: number }> {
	const days = await retentionDays();
	// 0 keeps every marked scenario. The user can still remove them all.
	if (scope === "expired" && (!Number.isInteger(days) || days <= 0)) {
		return { removed: 0 };
	}
	await assertWorkflowIdle();
	const db = await getDb();
	const filter = purgeFilter(scope, days);
	const scenarioIds = stringIds(
		await db.collection(collections.scenarios).distinct("scenario", filter),
	);
	const result = await db.collection(collections.scenarios).deleteMany(filter);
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
		await deleteScenarioData(db, id);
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
	}
	return { removed: result.deletedCount };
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

async function deleteScenarioData(
	db: Database,
	scenarioId: string,
): Promise<void> {
	const filter = { scenario: scenarioId };
	const names = [
		collections.results,
		collections.evaluations,
		collections.scores,
		inferenceOverrides,
	];
	for (const name of names) {
		await db.collection(name).deleteMany(filter);
	}
	await db.collection(collections.stats).deleteMany({
		scenario: scenarioId,
		scope: { $ne: "root" },
	});
	await db.collection(pins).deleteMany({
		$or: [{ scenario: scenarioId }, { "ref.scenario": scenarioId }],
	});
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
