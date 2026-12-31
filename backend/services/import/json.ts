/**
 * Import a benchmark JSON export.
 * Metadata is read first and checked. Documents are not migrated.
 * A document already stored is left as it is.
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { Collection, Document } from "mongodb";
import {
	type SchemaMetadata,
	schemaVersion,
} from "../../../shared/types/meta.js";
import { getDb } from "../../db/connection.js";
import { withDocumentId } from "../../db/documentId.js";
import { isRecord, parseJson } from "../../db/documents.js";
import { ensureSchemaMeta } from "../../db/schemaMeta.js";
import { collections, ensureIndexes } from "../../db/setup-indexes.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { errorText } from "../utils.js";

export type JsonImportOptions = {
	dryRun?: boolean;
	jsonPath: string;
};

export type JsonImportCounts = {
	scenarios: number;
	models: number;
	results: number;
	evaluations: number;
	scores: number;
	stats: number;
	inference_overrides: number;
};

export type JsonImportReport = {
	meta: SchemaMetadata;
	inserted: JsonImportCounts;
	skipped: JsonImportCounts;
	dryRun: boolean;
};

type Log = (line: string) => void;

type CollectionSpec = {
	name: keyof JsonImportCounts;
	collection: string;
	filterOf: (document: Record<string, unknown>) => Record<string, unknown>;
};

const specs: CollectionSpec[] = [
	{
		name: "models",
		collection: collections.models,
		filterOf: (document) => ({ key: document.key }),
	},
	{
		name: "scenarios",
		collection: collections.scenarios,
		filterOf: (document) => ({ scenario: document.scenario }),
	},
	{
		name: "results",
		collection: collections.results,
		filterOf: (document) => ({
			scenario: document.scenario,
			key: document.key,
		}),
	},
	{
		name: "stats",
		collection: collections.stats,
		filterOf: (document) => ({
			scope: document.scope,
			scenario: document.scenario,
			run_time: document.run_time,
		}),
	},
	{
		name: "scores",
		collection: collections.scores,
		filterOf: (document) => ({
			scenario: document.scenario,
			judge_model: document.judge_model ?? null,
			provider: document.provider ?? null,
		}),
	},
	{
		name: "evaluations",
		collection: collections.evaluations,
		filterOf: (document) => ({
			scenario: document.scenario,
			model: document.model,
			provider: document.provider ?? null,
		}),
	},
	{
		name: "inference_overrides",
		collection: collections.inferenceOverrides,
		filterOf: (document) => ({
			scenario: document.scenario,
			key: document.key,
		}),
	},
];

export async function importBenchmarkJson(
	options: JsonImportOptions,
	log: Log = () => {},
): Promise<JsonImportReport> {
	const filePath = jsonFilePath(options.jsonPath);
	log(`Reading metadata from ${filePath}.`);
	const parsed = readExport(filePath);
	const meta = readMetadata(parsed);
	log(
		`Schema version ${meta.schema_version}, app version ${meta.app_version}, exported at ${meta.exported_at}.`,
	);
	checkMetadata(meta);
	const documents = readDocuments(parsed);
	const counts = countDocuments(documents);
	log(countLine("Prepared", counts));
	if (options.dryRun) {
		log("Dry run. Nothing was written.");
		return {
			meta,
			inserted: counts,
			skipped: emptyCounts(),
			dryRun: true,
		};
	}
	log("Updating indexes.");
	await ensureIndexes();
	await ensureSchemaMeta();
	const db = await getDb();
	log(`Connected to ${db.databaseName}.`);
	const inserted = emptyCounts();
	const skipped = emptyCounts();
	for (const spec of specs) {
		const result = await insertNew(
			db.collection(spec.collection),
			documents[spec.name],
			spec.filterOf,
		);
		inserted[spec.name] = result.inserted;
		skipped[spec.name] = result.skipped;
	}
	log(countLine("Inserted", inserted));
	log(countLine("Left existing", skipped));
	return { meta, inserted, skipped, dryRun: false };
}

export function jsonFilePath(value: string): string {
	const resolved = path.isAbsolute(value)
		? value
		: path.resolve(process.cwd(), value);
	if (existsSync(resolved) && statSync(resolved).isDirectory()) {
		return path.join(resolved, config.paths.exportFile);
	}
	return resolved;
}

function readExport(filePath: string): Record<string, unknown> {
	let text: string;
	try {
		text = readFileSync(filePath, "utf8");
	} catch (error) {
		throw new Error(messages.import.jsonMissing(filePath, errorText(error)));
	}
	let parsed: unknown;
	try {
		parsed = parseJson(text);
	} catch (error) {
		throw new Error(messages.import.jsonInvalid(filePath, errorText(error)));
	}
	if (!isRecord(parsed)) {
		throw new Error(messages.import.jsonNotObject(filePath));
	}
	return parsed;
}

function readMetadata(parsed: Record<string, unknown>): SchemaMetadata {
	if (!isRecord(parsed.meta)) {
		throw new Error(messages.import.metadataMissing);
	}
	const schema = parsed.meta.schema_version;
	const app = parsed.meta.app_version;
	const exported = parsed.meta.exported_at;
	if (typeof schema !== "number" || !Number.isInteger(schema) || schema < 1) {
		throw new Error(messages.import.metadataInvalid);
	}
	if (typeof app !== "string" || !app.trim()) {
		throw new Error(messages.import.metadataInvalid);
	}
	if (typeof exported !== "string" || !exported.trim()) {
		throw new Error(messages.import.metadataInvalid);
	}
	return {
		schema_version: schema,
		app_version: app.trim(),
		exported_at: exported.trim(),
	};
}

function checkMetadata(meta: SchemaMetadata): void {
	if (meta.schema_version !== schemaVersion) {
		throw new Error(
			messages.import.schemaUnsupported(meta.schema_version, schemaVersion),
		);
	}
}

function readDocuments(
	parsed: Record<string, unknown>,
): Record<keyof JsonImportCounts, Record<string, unknown>[]> {
	return {
		models: documentList(parsed.models, "models"),
		scenarios: documentList(parsed.scenarios, "scenarios"),
		results: documentList(parsed.results, "results"),
		evaluations: documentList(parsed.evaluations, "evaluations"),
		scores: documentList(parsed.scores, "scores"),
		stats: documentList(parsed.stats, "stats"),
		inference_overrides: documentList(
			parsed.inference_overrides,
			"inference_overrides",
		),
	};
}

function documentList(value: unknown, name: string): Record<string, unknown>[] {
	if (value === undefined) {
		return [];
	}
	if (!Array.isArray(value)) {
		throw new Error(messages.import.jsonList(name));
	}
	const documents: Record<string, unknown>[] = [];
	for (const item of value) {
		if (!isRecord(item)) {
			throw new Error(messages.import.jsonList(name));
		}
		documents.push(item);
	}
	return documents;
}

async function insertNew(
	collection: Collection<Document>,
	documents: Record<string, unknown>[],
	filterOf: (document: Record<string, unknown>) => Record<string, unknown>,
): Promise<{ inserted: number; skipped: number }> {
	let inserted = 0;
	let skipped = 0;
	for (const document of documents) {
		const stamped = withDocumentId(document);
		const filter = filterOf(stamped);
		if (missingIdentity(filter)) {
			skipped += 1;
			continue;
		}
		const result = await collection.updateOne(
			filter,
			{ $setOnInsert: stamped as Document },
			{ upsert: true },
		);
		if (result.upsertedCount > 0) {
			inserted += 1;
		} else {
			skipped += 1;
		}
	}
	return { inserted, skipped };
}

function missingIdentity(filter: Record<string, unknown>): boolean {
	return Object.entries(filter).some(([field, value]) => {
		if (field === "scenario" && value === null) {
			return false;
		}
		return value === undefined || value === null || value === "";
	});
}

function countDocuments(
	documents: Record<keyof JsonImportCounts, Record<string, unknown>[]>,
): JsonImportCounts {
	return {
		scenarios: documents.scenarios.length,
		models: documents.models.length,
		results: documents.results.length,
		evaluations: documents.evaluations.length,
		scores: documents.scores.length,
		stats: documents.stats.length,
		inference_overrides: documents.inference_overrides.length,
	};
}

function countLine(verb: string, counts: JsonImportCounts): string {
	return `${verb} scenarios ${counts.scenarios}, models ${counts.models}, results ${counts.results}, evaluations ${counts.evaluations}, scores ${counts.scores}, stats ${counts.stats}, inference overrides ${counts.inference_overrides}.`;
}

function emptyCounts(): JsonImportCounts {
	return {
		scenarios: 0,
		models: 0,
		results: 0,
		evaluations: 0,
		scores: 0,
		stats: 0,
		inference_overrides: 0,
	};
}
