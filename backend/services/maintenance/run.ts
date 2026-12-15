/**
 * One cleanup pass after the API starts listening.
 * It removes expired deleted scenarios, then inactive models
 * that nothing still references. A count of zero is quiet.
 * A failure is logged and that action stops. The pass does not repeat
 * until the next time the API process starts.
 */

import { getDb } from "../../db/connection.js";
import { runningJob } from "../../db/jobs.js";
import { purgeMarked, retentionDays } from "../../db/scenarioDeletion.js";
import { collections } from "../../db/setup-indexes.js";
import { messages } from "../messages.js";
import { recordNotification } from "../notifications/record.js";
import { assertWorkflowIdle } from "../process/busy.js";
import { publish } from "../process/feed.js";
import { findActive } from "../process/job.js";
import { errorText } from "../utils.js";

const retryMs = 30_000;
const inferenceOverrides = "inference_overrides";
const pins = "pins";

type Database = Awaited<ReturnType<typeof getDb>>;

export async function purgeExpiredScenarios(): Promise<number> {
	const days = await retentionDays();
	if (!Number.isInteger(days) || days <= 0) {
		return 0;
	}
	const result = await purgeMarked("expired");
	return result.removed;
}

export async function removeInactiveModels(): Promise<number> {
	await assertWorkflowIdle();
	const db = await getDb();
	const models = await db
		.collection(collections.models)
		.find({ active: false }, { projection: { key: 1 } })
		.toArray();
	let removed = 0;
	for (const model of models) {
		const key = model.key;
		if (typeof key !== "string" || !key) {
			continue;
		}
		if (await modelIsReferenced(db, key)) {
			continue;
		}
		const result = await db
			.collection(collections.models)
			.deleteOne({ key, active: false });
		removed += result.deletedCount;
	}
	return removed;
}

export function scheduleMaintenance(options: { delayMs: number }): void {
	const timer = setTimeout(() => {
		void runMaintenance();
	}, options.delayMs);
	timer.unref();
}

async function runMaintenance(): Promise<void> {
	try {
		while (await maintenanceBlocked()) {
			await wait(retryMs);
		}
	} catch (error) {
		logKept("error", messages.maintenance.failed(errorText(error)));
		return;
	}
	await runTask(
		purgeExpiredScenarios,
		messages.maintenance.scenariosRemoved,
		messages.maintenance.scenariosFailed,
	);
	await runTask(
		removeInactiveModels,
		messages.maintenance.modelsRemoved,
		messages.maintenance.modelsFailed,
	);
}

async function runTask(
	work: () => Promise<number>,
	removed: (count: number) => string,
	failed: (error: string) => string,
): Promise<void> {
	try {
		const count = await work();
		if (count <= 0) {
			return;
		}
		const line = removed(count);
		logKept("info", line);
		await recordNotification(
			{
				level: "success",
				title: line,
				source: "maintenance",
			},
			(notice) => {
				logKept("error", notice);
			},
		);
	} catch (error) {
		logKept("error", failed(errorText(error)));
	}
}

async function maintenanceBlocked(): Promise<boolean> {
	if (findActive()) {
		return true;
	}
	const job = await runningJob();
	return job !== null;
}

async function modelIsReferenced(db: Database, key: string): Promise<boolean> {
	const projection = { projection: { _id: 1 } };
	const found = await Promise.all([
		db.collection(collections.results).findOne({ key }, projection),
		db.collection(collections.scores).findOne(
			{
				$or: [{ "models.key": key }, { judge_model: key }],
			},
			projection,
		),
		db.collection(collections.evaluations).findOne(
			{
				$or: [{ evaluated_keys: key }, { "results.key": key }, { model: key }],
			},
			projection,
		),
		db.collection(collections.stats).findOne({ "models.key": key }, projection),
		db.collection(inferenceOverrides).findOne({ key }, projection),
		db.collection(pins).findOne(
			{
				$or: [{ key }, { "ref.key": key }],
			},
			projection,
		),
	]);
	return found.some((document) => document !== null);
}

function logKept(level: "info" | "error", summary: string): void {
	publish({
		jobId: null,
		level,
		source: "backend",
		kind: "text",
		summary,
		body: null,
		stack: null,
		keep: true,
	});
}

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
