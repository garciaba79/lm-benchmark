/**
 * Job status documents for benchmark and evaluate.
 *
 * The shell still polls the in-memory log. This collection is the durable
 * copy of state, error, and timing.
 */

import type { JobStore } from "../services/process/job.js";
import { getDb } from "./connection.js";
import { collections } from "./setup-indexes.js";

export const mongoJobs: JobStore = {
	async save(job) {
		const db = await getDb();
		await db.collection(collections.jobs).replaceOne({ id: job.id }, job, {
			upsert: true,
		});
	},
};
