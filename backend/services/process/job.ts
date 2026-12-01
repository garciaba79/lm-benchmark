import { randomUUID } from "node:crypto";
import { errorText } from "../utils.js";

export type JobState = "running" | "finished" | "error" | "cancelled";

export type JobStatus = {
	id: string;
	state: JobState;
	error: string | null;
	aborted: boolean;
};

export type StoredJob = {
	id: string;
	type: string;
	state: JobState;
	error: string | null;
	created: string;
	updated: string;
	finished: string | null;
	scenario: string | null;
	dry_run: boolean;
};

export type JobStore = {
	save(job: StoredJob): Promise<void>;
};

export type JobOptions = {
	type?: string;
	jobs?: JobStore;
	scenario?: string;
	dryRun?: boolean;
};

export type JobHandle = {
	id: string;
	status: () => JobStatus;
	logs: () => string[];
};

export type JobControl = {
	aborted: () => boolean;
};

type JobRecord = {
	state: JobState;
	error: string | null;
	abort: boolean;
};

const jobs = new Map<string, JobRecord>();

export function startJob(
	work: (
		log: (line: string) => void,
		control: JobControl,
	) => Promise<void> | void,
	options: JobOptions = {},
): JobHandle {
	const id = randomUUID();
	const created = new Date().toISOString();
	const record: JobRecord = { state: "running", error: null, abort: false };
	jobs.set(id, record);
	const queue: string[] = [];
	const log = (line: string) => {
		queue.push(line);
	};
	const control: JobControl = {
		aborted: () => record.abort,
	};
	void runStoredJob(id, created, record, log, control, work, options);
	return {
		id,
		status: () => ({
			id,
			state: record.state,
			error: record.error,
			aborted: record.abort,
		}),
		logs: () => queue.splice(0, queue.length),
	};
}

async function runStoredJob(
	id: string,
	created: string,
	record: JobRecord,
	log: (line: string) => void,
	control: JobControl,
	work: (
		log: (line: string) => void,
		control: JobControl,
	) => Promise<void> | void,
	options: JobOptions,
): Promise<void> {
	try {
		await persistJob(options, log, {
			id,
			state: "running",
			error: null,
			created,
			finished: null,
		});
		await work(log, control);
		if (record.state !== "running") {
			return;
		}
		const state = record.abort ? "cancelled" : "finished";
		await persistJob(options, log, {
			id,
			state,
			error: null,
			created,
			finished: new Date().toISOString(),
		});
		record.state = state;
	} catch (reason) {
		if (record.state !== "running") {
			return;
		}
		record.error = errorText(reason);
		await persistJob(options, log, {
			id,
			state: "error",
			error: record.error,
			created,
			finished: new Date().toISOString(),
		});
		record.state = "error";
	}
}

async function persistJob(
	options: JobOptions,
	log: (line: string) => void,
	job: {
		id: string;
		state: JobState;
		error: string | null;
		created: string;
		finished: string | null;
	},
): Promise<void> {
	if (!options.jobs || !options.type) {
		return;
	}
	const updated = new Date().toISOString();
	try {
		await options.jobs.save({
			id: job.id,
			type: options.type,
			state: job.state,
			error: job.error,
			created: job.created,
			updated,
			finished: job.finished,
			scenario: options.scenario ?? null,
			dry_run: options.dryRun === true,
		});
	} catch (error) {
		if (job.state === "running") {
			throw error;
		}
		log(`Failed to record job status: ${errorText(error)}`);
	}
}

export function cancelJob(handle: JobHandle): void {
	const record = jobs.get(handle.id);
	if (record?.state !== "running") {
		return;
	}
	record.abort = true;
}
