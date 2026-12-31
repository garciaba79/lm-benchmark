/**
 * Idempotent MongoDB collections and indexes for lm-benchmark.
 *
 * Usage (from the repository root, after the container is up):
 *   npx tsx backend/db/setup-indexes.ts
 *
 * Shapes follow the JSON the services already write. This script does not
 * read or migrate data/scenarios/ or data/results/. It does not copy values from one
 * collection onto another.
 *
 * Each identity has one live document. Before a unique index is created,
 * older documents for that identity are deleted and the latest date is kept.
 * A result, evaluation, or score that is only a soft-deleted copy is removed.
 * A scenario that is only soft-deleted stays, and the latest deleted copy is
 * kept. Stats keep every dated copy. The unique key is scope, scenario, and
 * run_time.
 *
 * Questions, the system prompt, and the context size live on the scenario
 * document. The latest hardware snapshot is the meta document named
 * hardware. Benchmark and evaluate
 * write one job document per run. settings stores one document named app.
 * events stores console lines worth keeping. notifications stores one
 * completion or failure row per real command. The first run also writes the
 * settings document named app when that document is missing, including the
 * console height default, and the schema meta document when that document
 * is missing.
 * Every document stores its UUID in `_id`.
 */

import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { Collection, Document, IndexDescription } from "mongodb";
import { config } from "../services/config.js";
import { versionMillis } from "../services/import/dates.js";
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
	inferenceOverrides: "inference_overrides",
	pins: "pins",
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
				key: { scenario: 1 },
				unique: true,
				name: "scenario_unique",
			},
			{ key: { status: 1 }, name: "status" },
		],
	},
	{
		name: collections.results,
		indexes: [
			{
				key: { scenario: 1, key: 1 },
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
				key: { scenario: 1, judge_model: 1, provider: 1 },
				unique: true,
				name: "scenario_model_unique",
			},
			{ key: { "models.key": 1 }, name: "model_key" },
		],
	},
	{
		name: collections.evaluations,
		indexes: [
			{
				key: { scenario: 1, model: 1, provider: 1 },
				unique: true,
				name: "scenario_model_unique",
			},
		],
	},
	{
		name: collections.inferenceOverrides,
		indexes: [
			{
				key: { scenario: 1, key: 1 },
				unique: true,
				name: "scenario_model_unique",
			},
		],
	},
	{
		name: collections.pins,
		indexes: [
			{ key: { refKey: 1 }, unique: true, name: "ref_unique" },
			{ key: { kind: 1 }, name: "kind" },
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

const identityCollapse: {
	name: string;
	fields: string[];
	/** Soft-deleted copies are not a live document. Drop the group when every copy is marked. */
	dropMarked: boolean;
}[] = [
	{ name: collections.scenarios, fields: ["scenario"], dropMarked: false },
	{ name: collections.results, fields: ["scenario", "key"], dropMarked: true },
	{
		name: collections.evaluations,
		fields: ["scenario", "model", "provider"],
		dropMarked: true,
	},
	{
		name: collections.scores,
		fields: ["scenario", "judge_model", "provider"],
		dropMarked: true,
	},
];

export async function ensureIndexes(): Promise<void> {
	const db = await getDb();
	for (const spec of collectionIndexes) {
		await ensureCollection(spec.name);
	}
	for (const spec of identityCollapse) {
		await collapseIdentity(
			db.collection(spec.name),
			spec.fields,
			spec.dropMarked,
		);
	}
	for (const spec of collectionIndexes) {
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
		const { ensureSettingsDocument } = await import("./settings/store.js");
		await ensureSettingsDocument();
		console.log("settings document ready");
		const { ensureSchemaMeta } = await import("./schemaMeta.js");
		await ensureSchemaMeta();
		console.log("schema metadata ready");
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

async function collapseIdentity(
	collection: Collection,
	fields: readonly string[],
	dropMarked: boolean,
): Promise<void> {
	const documents = await collection.find({}).toArray();
	const groups = new Map<string, Document[]>();
	for (const document of documents) {
		const id = fields.map((field) => String(document[field] ?? "")).join("\0");
		const group = groups.get(id) ?? [];
		group.push(document);
		groups.set(id, group);
	}
	const remove: Document["_id"][] = [];
	for (const group of groups.values()) {
		if (group.length < 2) {
			continue;
		}
		if (dropMarked && group.every((document) => markedDeleted(document))) {
			for (const document of group) {
				remove.push(document._id);
			}
			continue;
		}
		const ranked = group
			.filter((document) => !dropMarked || !markedDeleted(document))
			.sort(compareKeep);
		const keeper = ranked[ranked.length - 1];
		if (!keeper) {
			continue;
		}
		for (const document of group) {
			if (document._id !== keeper._id) {
				remove.push(document._id);
			}
		}
	}
	if (remove.length > 0) {
		await collection.deleteMany({ _id: { $in: remove } });
	}
}

function compareKeep(left: Document, right: Document): number {
	const leftRank = keepRank(left);
	const rightRank = keepRank(right);
	for (let index = 0; index < leftRank.length; index += 1) {
		const a = leftRank[index] ?? 0;
		const b = rightRank[index] ?? 0;
		if (a < b) {
			return -1;
		}
		if (a > b) {
			return 1;
		}
	}
	const leftId = String(left._id ?? "");
	const rightId = String(right._id ?? "");
	if (leftId < rightId) {
		return -1;
	}
	if (leftId > rightId) {
		return 1;
	}
	return 0;
}

function keepRank(document: Document): number[] {
	const authored = document.source === "file" ? 0 : 1;
	return [versionMillis(document), authored];
}

function markedDeleted(document: Document): boolean {
	return typeof document.deleted_at === "string" && document.deleted_at !== "";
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
