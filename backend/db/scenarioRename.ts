/**
 * Move a scenario business key.
 * Name and category changes are not destructive. Results and evaluations stay.
 * The document id does not change.
 */

import type { PinKind, PinRef } from "../../shared/types/pin.js";
import { pinRefKey } from "../../shared/types/pin.js";
import { getDb } from "./connection.js";
import { isRecord } from "./documents.js";
import { collections } from "./setup-indexes.js";

export class ScenarioKeyError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ScenarioKeyError";
	}
}

const keyedCollections = [
	collections.results,
	collections.evaluations,
	collections.scores,
	collections.stats,
	collections.inferenceOverrides,
	collections.jobs,
] as const;

export async function renameScenarioKey(
	from: string,
	to: string,
): Promise<void> {
	if (from === to) {
		return;
	}
	const db = await getDb();
	const scenarios = db.collection(collections.scenarios);
	const taken = await scenarios.findOne(
		{ scenario: to },
		{ projection: { _id: 1 } },
	);
	if (taken) {
		throw new ScenarioKeyError(
			"A scenario already uses that category and name.",
		);
	}
	for (const name of keyedCollections) {
		await db
			.collection(name)
			.updateMany({ scenario: from }, { $set: { scenario: to } });
	}
	await db
		.collection(collections.results)
		.updateMany(
			{ "scenario_version.scenario": from },
			{ $set: { "scenario_version.scenario": to } },
		);
	await renamePins(from, to);
	await renameRootStats(from, to);
}

async function renamePins(from: string, to: string): Promise<void> {
	const db = await getDb();
	const pins = db.collection(collections.pins);
	const documents = await pins
		.find({
			$or: [{ "ref.scenario": from }, { scenario: from }],
		})
		.toArray();
	for (const document of documents) {
		const ref = isRecord(document.ref) ? { ...document.ref } : {};
		if (ref.scenario === from) {
			ref.scenario = to;
		}
		const kind = document.kind;
		const nextRef = pinRefOf(kind, ref);
		const refKey = nextRef
			? pinRefKey(kind as PinKind, nextRef)
			: document.refKey;
		await pins.updateOne(
			{ _id: document._id },
			{
				$set: {
					ref,
					refKey,
					...(document.scenario === from ? { scenario: to } : {}),
				},
			},
		);
	}
}

function pinRefOf(kind: unknown, ref: Record<string, unknown>): PinRef | null {
	if (
		kind !== "result" &&
		kind !== "evaluation" &&
		kind !== "model" &&
		kind !== "scenario"
	) {
		return null;
	}
	const scenario = typeof ref.scenario === "string" ? ref.scenario : undefined;
	const key = typeof ref.key === "string" ? ref.key : undefined;
	const provider = typeof ref.provider === "string" ? ref.provider : undefined;
	const model = typeof ref.model === "string" ? ref.model : undefined;
	return { scenario, key, provider, model };
}

async function renameRootStats(from: string, to: string): Promise<void> {
	const db = await getDb();
	const stats = db.collection(collections.stats);
	const documents = await stats.find({ scope: "root" }).toArray();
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
			const scenarios = row.scenarios.map((id: unknown) => {
				if (id === from) {
					changed = true;
					return to;
				}
				return id;
			});
			models.push({ ...row, scenarios });
		}
		if (!changed) {
			continue;
		}
		await stats.updateOne({ _id: document._id }, { $set: { models } });
	}
}
