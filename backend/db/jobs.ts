/**
 * Job status documents for benchmark and evaluate.
 *
 * The shell still polls the in-memory log. This collection is the durable
 * copy of state, error, and timing.
 */

import { type JobDocument, JobState } from "../../shared/types/job.js";
import type { JobStore } from "../services/process/job.js";
import { getDb } from "./connection.js";
import { collections } from "./setup-indexes.js";

export const mongoJobs: JobStore = {
	async save(job) {
		const db = await getDb();
		await db
			.collection<JobDocument>(collections.jobs)
			.replaceOne({ _id: job._id }, job, {
				upsert: true,
			});
	},
};

/** The newest stored run whose process is still alive. */
export async function runningJob(): Promise<{
	id: string;
	type: JobDocument["type"];
} | null> {
	const document = await runningJobDocument();
	if (!document) {
		return null;
	}
	return { id: document._id, type: document.type };
}

/** The newest stored running job whose process is still alive, including progress. */
export async function runningJobDocument(): Promise<JobDocument | null> {
	const db = await getDb();
	const documents = await db
		.collection<JobDocument>(collections.jobs)
		.find({ state: JobState.Running })
		.sort({ created: -1 })
		.limit(20)
		.toArray();
	for (const document of documents) {
		if (!processAlive(document.pid)) {
			continue;
		}
		return document;
	}
	return null;
}

export async function findJob(id: string): Promise<JobDocument | null> {
	const db = await getDb();
	return db.collection<JobDocument>(collections.jobs).findOne({ _id: id });
}

function processAlive(pid: number | undefined): boolean {
	if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) {
		return false;
	}
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		const code =
			error && typeof error === "object" && "code" in error ? error.code : "";
		return code === "EPERM";
	}
}
