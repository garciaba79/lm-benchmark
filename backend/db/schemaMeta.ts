/**
 * One schema document in the meta collection.
 * Created when it is missing. Export updates the app version and timestamp.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import {
	MetaName,
	type SchemaMetaDocument,
	type SchemaMetadata,
	schemaVersion,
} from "../../shared/types/meta.js";
import { config } from "../services/config.js";
import { getDb } from "./connection.js";
import { replaceNamed } from "./documentId.js";
import { collections } from "./setup-indexes.js";

const schemaName = MetaName.Schema;

export function appVersion(): string {
	const parsed: unknown = JSON.parse(
		readFileSync(path.join(config.paths.repoRoot, "package.json"), "utf8"),
	);
	if (
		parsed &&
		typeof parsed === "object" &&
		"version" in parsed &&
		typeof parsed.version === "string" &&
		parsed.version.trim()
	) {
		return parsed.version.trim();
	}
	throw new Error("The root package.json version is missing.");
}

export function schemaMetadata(exportedAt: string): SchemaMetadata {
	return {
		schema_version: schemaVersion,
		app_version: appVersion(),
		exported_at: exportedAt,
	};
}

export async function ensureSchemaMeta(): Promise<SchemaMetaDocument> {
	const db = await getDb();
	const collection = db.collection(collections.meta);
	const current = await collection.findOne({ name: schemaName });
	if (current) {
		return asSchemaDocument(current);
	}
	await replaceNamed(collection, schemaName, {
		schema_version: schemaVersion,
		app_version: appVersion(),
		exported_at: null,
	});
	const created = await collection.findOne({ name: schemaName });
	if (!created) {
		throw new Error("The schema metadata document was not stored.");
	}
	return asSchemaDocument(created);
}

export async function saveSchemaExport(
	exportedAt: string,
): Promise<SchemaMetadata> {
	await ensureSchemaMeta();
	const metadata = schemaMetadata(exportedAt);
	const db = await getDb();
	await replaceNamed(db.collection(collections.meta), schemaName, {
		schema_version: metadata.schema_version,
		app_version: metadata.app_version,
		exported_at: metadata.exported_at,
	});
	return metadata;
}

function asSchemaDocument(document: {
	_id?: unknown;
	schema_version?: unknown;
	app_version?: unknown;
	exported_at?: unknown;
}): SchemaMetaDocument {
	if (typeof document._id !== "string" || !document._id) {
		throw new Error("The schema metadata document is missing an id.");
	}
	return {
		_id: document._id,
		name: MetaName.Schema,
		schema_version:
			typeof document.schema_version === "number"
				? document.schema_version
				: schemaVersion,
		app_version:
			typeof document.app_version === "string" && document.app_version
				? document.app_version
				: appVersion(),
		exported_at:
			typeof document.exported_at === "string" && document.exported_at
				? document.exported_at
				: null,
	};
}
