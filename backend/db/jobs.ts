/**
 * Job status documents for benchmark and evaluate.
 *
 * The shell still polls the in-memory log. This collection is the durable
 * copy of state, error, and timing.
 */

import type { JobDocument } from "../../shared/types/job.js";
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
