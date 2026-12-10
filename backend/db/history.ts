/**
 * Historical scenario, result, and evaluation versions.
 *
 * Current reads use the newest date. These lists keep every stored copy
 * that is not marked for deletion, newest first. A missing document is missing.
 */

import type { Document } from "mongodb";
import { getDb } from "./connection.js";
import { versionMillis } from "./current.js";
import { withoutInternal } from "./documents.js";
import { liveFilter } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";

export async function listScenarioVersions(
	scenarioId: string,
): Promise<Record<string, unknown>[]> {
	return listByDate(
		collections.scenarios,
		liveFilter({ scenario: scenarioId }),
	);
}

export async function listResults(
	scenarioId: string,
	modelKey?: string,
): Promise<Record<string, unknown>[]> {
	const filter: Record<string, unknown> = { scenario: scenarioId };
	if (modelKey) {
		filter.key = modelKey;
	}
	return listByDate(collections.results, liveFilter(filter));
}

export async function listEvaluations(
	scenarioId: string,
	modelKey?: string,
): Promise<Record<string, unknown>[]> {
	const filter: Record<string, unknown> = { scenario: scenarioId };
	if (modelKey) {
		filter["results.key"] = modelKey;
	}
	return listByDate(collections.evaluations, liveFilter(filter));
}

async function listByDate(
	name: string,
	filter: Record<string, unknown>,
): Promise<Record<string, unknown>[]> {
	const db = await getDb();
	const documents = await db.collection(name).find(filter).toArray();
	documents.sort(byNewest);
	return documents.map((document) => withoutInternal(document));
}

function byNewest(left: Document, right: Document): number {
	const delta = versionMillis(right) - versionMillis(left);
	if (delta !== 0) {
		return delta;
	}
	const leftFile = left.source === "file" ? 1 : 0;
	const rightFile = right.source === "file" ? 1 : 0;
	return leftFile - rightFile;
}
