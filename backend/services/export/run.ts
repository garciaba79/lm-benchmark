/**
 * Write benchmark JSON and schema metadata.
 * The file holds scenarios, models, results, evaluations, scores, stats,
 * and inference overrides. It does not hold the data key or encrypted secrets.
 */

import { existsSync, statSync } from "node:fs";
import path from "node:path";
import type { SchemaMetadata } from "../../../shared/types/meta.js";
import { getDb } from "../../db/connection.js";
import { isRecord } from "../../db/documents.js";
import {
	ensureSchemaMeta,
	saveSchemaExport,
	schemaMetadata,
} from "../../db/schemaMeta.js";
import { collections } from "../../db/setup-indexes.js";
import { jobStore } from "../../db/store.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { type JobHandle, JobType, startJob } from "../process/job.js";
import { isSecretCipher } from "../settings/secretBox.js";
import { commitWrites, stageWrite } from "../storage/atomicWrite.js";

export type ExportOptions = {
	dryRun?: boolean;
	path?: string;
};

export type ExportCounts = {
	scenarios: number;
	models: number;
	results: number;
	evaluations: number;
	scores: number;
	stats: number;
	inference_overrides: number;
};

export type BenchmarkExport = {
	meta: SchemaMetadata;
	scenarios: Record<string, unknown>[];
	models: Record<string, unknown>[];
	results: Record<string, unknown>[];
	evaluations: Record<string, unknown>[];
	scores: Record<string, unknown>[];
	stats: Record<string, unknown>[];
	inference_overrides: Record<string, unknown>[];
};

type Log = (line: string) => void;

export function run(options: ExportOptions = {}): JobHandle {
	return startJob(
		async (log) => {
			await exportBenchmark(options, log);
		},
		{
			type: JobType.Export,
			jobs: jobStore(),
			dryRun: options.dryRun === true,
		},
	);
}

export async function exportBenchmark(
	options: ExportOptions = {},
	log: Log = () => {},
): Promise<BenchmarkExport> {
	const directory = exportDirectory(options.path);
	const filePath = path.join(directory, config.paths.exportFile);
	log(`Reading benchmark data for ${filePath}.`);
	if (options.dryRun !== true) {
		await ensureSchemaMeta();
	}
	const exportedAt = new Date().toISOString();
	const payload = await readPayload(schemaMetadata(exportedAt));
	assertNoSecrets(payload);
	const counts = countPayload(payload);
	log(countLine(counts));
	log(
		`Metadata: schema version ${payload.meta.schema_version}, app version ${payload.meta.app_version}.`,
	);
	if (options.dryRun) {
		log(`Dry run. Would write ${filePath}. Nothing was written.`);
		return payload;
	}
	if (existsSync(directory) && !statSync(directory).isDirectory()) {
		throw new Error(messages.export.pathNotDirectory(directory));
	}
	payload.meta = await saveSchemaExport(exportedAt);
	assertNoSecrets(payload);
	const pending = stageWrite(filePath, `${JSON.stringify(payload, null, 2)}\n`);
	commitWrites([pending]);
	log(`Wrote ${filePath}.`);
	return payload;
}

export function exportDirectory(value?: string): string {
	const trimmed = value?.trim() ?? "";
	if (!trimmed) {
		return config.paths.exportDir;
	}
	return path.isAbsolute(trimmed)
		? trimmed
		: path.resolve(process.cwd(), trimmed);
}

async function readPayload(meta: SchemaMetadata): Promise<BenchmarkExport> {
	const db = await getDb();
	return {
		meta,
		scenarios: await readCollection(db, collections.scenarios, ["scenario"]),
		models: await readCollection(db, collections.models, ["key"]),
		results: await readCollection(db, collections.results, ["scenario", "key"]),
		evaluations: await readCollection(db, collections.evaluations, [
			"scenario",
			"provider",
			"model",
		]),
		scores: await readCollection(db, collections.scores, [
			"scenario",
			"provider",
			"judge_model",
		]),
		stats: await readCollection(db, collections.stats, [
			"scope",
			"scenario",
			"run_time",
		]),
		inference_overrides: await readCollection(
			db,
			collections.inferenceOverrides,
			["scenario", "key"],
		),
	};
}

async function readCollection(
	db: Awaited<ReturnType<typeof getDb>>,
	name: string,
	sortFields: string[],
): Promise<Record<string, unknown>[]> {
	const documents = await db.collection(name).find({}).toArray();
	const rows = documents.map((document) => plainDocument(document));
	rows.sort((left, right) => compareFields(left, right, sortFields));
	return rows;
}

function plainDocument(document: object): Record<string, unknown> {
	return JSON.parse(JSON.stringify(document)) as Record<string, unknown>;
}

function compareFields(
	left: Record<string, unknown>,
	right: Record<string, unknown>,
	fields: string[],
): number {
	for (const field of fields) {
		const a = String(left[field] ?? "");
		const b = String(right[field] ?? "");
		if (a < b) {
			return -1;
		}
		if (a > b) {
			return 1;
		}
	}
	return 0;
}

function countPayload(payload: BenchmarkExport): ExportCounts {
	return {
		scenarios: payload.scenarios.length,
		models: payload.models.length,
		results: payload.results.length,
		evaluations: payload.evaluations.length,
		scores: payload.scores.length,
		stats: payload.stats.length,
		inference_overrides: payload.inference_overrides.length,
	};
}

function countLine(counts: ExportCounts): string {
	return `Prepared scenarios ${counts.scenarios}, models ${counts.models}, results ${counts.results}, evaluations ${counts.evaluations}, scores ${counts.scores}, stats ${counts.stats}, inference overrides ${counts.inference_overrides}.`;
}

function assertNoSecrets(value: unknown): void {
	if (containsSecret(value)) {
		throw new Error(messages.export.secretsOmitted);
	}
}

function containsSecret(value: unknown): boolean {
	if (isSecretCipher(value)) {
		return true;
	}
	if (Array.isArray(value)) {
		return value.some((item) => containsSecret(item));
	}
	if (!isRecord(value)) {
		return false;
	}
	if ("data_key" in value || "dataKey" in value) {
		return true;
	}
	return Object.values(value).some((item) => containsSecret(item));
}
