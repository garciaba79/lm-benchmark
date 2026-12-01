/**
 * MongoDB connection for the storage layer.
 *
 * Reads MONGODB_URI from the environment. MONGODB_DB_NAME overrides the
 * database in that URI. Otherwise the database is the URI path, then
 * lm_benchmark.
 *
 * Collection shapes and indexes are defined in setup-indexes.ts. Job
 * documents, and the scenario fields for questions, prompts, and helper
 * text, are written when the services switch to this database.
 */

import { type Db, MongoClient } from "mongodb";

const defaultDbName = "lm_benchmark";
const serverSelectionTimeoutMS = 10_000;

let client: MongoClient | null = null;
let database: Db | null = null;
let opening: Promise<Db> | null = null;

export function getDb(): Promise<Db> {
	if (database) {
		return Promise.resolve(database);
	}
	if (!opening) {
		opening = openDatabase().finally(() => {
			opening = null;
		});
	}
	return opening;
}

export async function closeDb(): Promise<void> {
	opening = null;
	const current = client;
	client = null;
	database = null;
	if (current) {
		await current.close();
	}
}

async function openDatabase(): Promise<Db> {
	const uri = mongoUri();
	const name = mongoDbName(uri);
	const next = new MongoClient(uri, { serverSelectionTimeoutMS });
	try {
		await next.connect();
	} catch (error) {
		await next.close();
		throw error;
	}
	client = next;
	database = next.db(name);
	return database;
}

function mongoUri(): string {
	const uri = process.env.MONGODB_URI?.trim() ?? "";
	if (!uri) {
		throw new Error("MONGODB_URI is not set.");
	}
	return uri;
}

function mongoDbName(uri: string): string {
	const named = process.env.MONGODB_DB_NAME?.trim() ?? "";
	if (named) {
		return named;
	}
	const fromUri = databaseInUri(uri);
	if (fromUri) {
		return fromUri;
	}
	return defaultDbName;
}

function databaseInUri(uri: string): string {
	try {
		return decodeURIComponent(new URL(uri).pathname.replace(/^\//, ""));
	} catch {
		const slash = uri.lastIndexOf("/");
		if (slash === -1) {
			return "";
		}
		return uri.slice(slash + 1).split("?")[0] ?? "";
	}
}
