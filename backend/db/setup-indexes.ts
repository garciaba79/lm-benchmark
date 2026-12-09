/**
 * Idempotent MongoDB collections and indexes for lm-benchmark.
 *
 * Usage (from the repository root, after the container is up):
 *   npx tsx backend/db/setup-indexes.ts
 *
 * Shapes follow the JSON the services already write. This script does not
 * read or migrate scenarios/ or results/.
 *
 * results keeps every transcript. The unique key is scenario, model key,
 * and created. A new run inserts a document. evaluations keeps every
 * judge conversation. The unique key is scenario, judge model, and
 * updated. A service write stores result links and inserts a document.
 * scenarios, scores, and stats keep every dated copy. The newest date is
 * the current copy. Readers choose it. This script does not import the files.
 * Questions, test, system_prompt, inference, and per-scenario
 * helper_summary are fields on the scenario document. The catalog helper
 * and the latest hardware snapshot are meta documents named
 * scenarios_helper and hardware. Historic model lists are stored with the
 * scenario, not in a separate collection. Benchmark and evaluate write one
 * job document per run. Job indexes use state, type, and created.
 * settings stores one document named app. The unique key is name.
 * events stores console lines worth keeping. Live ticks are not written.
 * A dismissed event stays in the collection and is hidden from the console.
 * notifications stores one completion or failure row per real command.
 * A dry run does not write one. The user deletes a row.
 * Every document stores its UUID in `_id`. MongoDB's built-in `_id` index
 * is the unique lookup. A new insert sets `_id`. A replace keeps it.
 */

import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { Collection, IndexDescription } from "mongodb";
import { config } from "../services/config.js";
import { closeDb, getDb } from "./connection.js";

export const collections = {
	models: "models",
	scenarios: "scenarios",
	results: "results",
	stats: "stats",
	scores: "scores",
	evaluations: "evaluations",
	jobs: "jobs",
	events: "events",
	notifications: "notifications",
	meta: "meta",
	settings: "settings",
} as const;

const collectionIndexes: { name: string; indexes: IndexDescription[] }[] = [
	{
		name: collections.models,
		indexes: [
			{ key: { key: 1 }, unique: true, name: "key_unique" },
			{ key: { active: 1 }, name: "active" },
		],
	},
	{
		name: collections.scenarios,
		indexes: [
			{
				key: { scenario: 1, created: 1 },
				unique: true,
				name: "scenario_unique",
			},
			{ key: { scenario: 1 }, name: "scenario" },
			{ key: { mode: 1 }, name: "mode" },
			{ key: { status: 1 }, name: "status" },
		],
	},
	{
		name: collections.results,
		indexes: [
			{
				key: { scenario: 1, key: 1, created: 1 },
				unique: true,
				name: "scenario_model_unique",
			},
			{ key: { key: 1 }, name: "model_key" },
		],
	},
	{
		name: collections.stats,
		indexes: [
			{
				key: { scope: 1, scenario: 1, run_time: 1 },
				unique: true,
				name: "scope_scenario_unique",
			},
			{ key: { "models.key": 1 }, name: "model_key" },
		],
	},
	{
		name: collections.scores,
		indexes: [
			{
				key: { scenario: 1, created: 1 },
				unique: true,
				name: "scenario_unique",
			},
			{ key: { "models.key": 1 }, name: "model_key" },
		],
	},
	{
		name: collections.evaluations,
		indexes: [
			{
				key: { scenario: 1, model: 1, updated: 1 },
				unique: true,
				name: "scenario_judge_unique",
			},
		],
	},
	{
		name: collections.jobs,
		indexes: [
			{ key: { state: 1, created: -1 }, name: "state_created" },
			{ key: { type: 1, state: 1, created: -1 }, name: "type_state_created" },
			{ key: { created: -1 }, name: "created_desc" },
		],
	},
	{
		name: collections.events,
		indexes: [
			{ key: { time: 1, _id: 1 }, name: "time_id" },
			{ key: { dismissed: 1, time: -1 }, name: "dismissed_time" },
			{ key: { jobId: 1, time: 1 }, name: "job_time" },
		],
	},
	{
		name: collections.notifications,
		indexes: [
			{ key: { created: -1 }, name: "created_desc" },
			{ key: { seen: 1 }, name: "seen" },
		],
	},
	{
		name: collections.meta,
		indexes: [{ key: { name: 1 }, unique: true, name: "name_unique" }],
	},
	{
		name: collections.settings,
		indexes: [{ key: { name: 1 }, unique: true, name: "name_unique" }],
	},
];

type ListedIndex = {
	name?: string;
	key?: Record<string, number | string>;
	unique?: boolean;
};

export async function ensureIndexes(): Promise<void> {
	const db = await getDb();
	for (const spec of collectionIndexes) {
		await ensureCollection(spec.name);
		await syncIndexes(db.collection(spec.name), spec.indexes);
	}
}

async function main(): Promise<void> {
	loadLocalEnv();
	const db = await getDb();
	try {
		console.log(`Connected to ${db.databaseName}`);
		await ensureIndexes();
		for (const spec of collectionIndexes) {
			console.log(`${spec.name} indexes ready`);
		}
		console.log("All indexes ensured.");
	} finally {
		await closeDb();
	}
}

async function ensureCollection(name: string): Promise<void> {
	const db = await getDb();
	const exists = await db
		.listCollections({ name }, { nameOnly: true })
		.hasNext();
	if (!exists) {
		await db.createCollection(name);
	}
}

async function syncIndexes(
	collection: Collection,
	specs: IndexDescription[],
): Promise<void> {
	const wanted = new Map(specs.map((spec) => [spec.name ?? "", spec] as const));
	const current = (await collection.indexes()) as ListedIndex[];
	for (const index of current) {
		if (!index.name || index.name === "_id_") {
			continue;
		}
		const spec = wanted.get(index.name);
		if (!spec || !sameIndex(index, spec)) {
			await collection.dropIndex(index.name);
		}
	}
	if (specs.length > 0) {
		await collection.createIndexes(specs);
	}
}

function sameIndex(index: ListedIndex, spec: IndexDescription): boolean {
	const specKey =
		spec.key instanceof Map ? Object.fromEntries(spec.key) : spec.key;
	return (
		JSON.stringify(index.key ?? null) === JSON.stringify(specKey) &&
		Boolean(index.unique) === Boolean(spec.unique)
	);
}

function loadLocalEnv(): void {
	if (process.env.MONGODB_URI?.trim()) {
		return;
	}
	const envPath = config.paths.envPath;
	if (!existsSync(envPath)) {
		return;
	}
	process.loadEnvFile(envPath);
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
	main().catch((error: unknown) => {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Index setup failed: ${message}`);
		process.exitCode = 1;
		return closeDb();
	});
}
