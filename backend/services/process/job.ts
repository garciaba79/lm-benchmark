import { randomUUID } from "node:crypto";
import type { FeedEvent } from "../../../shared/types/event.js";
import {
	type CancelReason,
	type JobDocument,
	type JobProgress,
	JobState,
	JobType,
} from "../../../shared/types/job.js";
import { errorText } from "../utils.js";
import { publish } from "./feed.js";

export type { JobDocument };
export { JobState, JobType };

export type JobStatus = {
	id: string;
	state: JobState;
	error: string | null;
	aborted: boolean;
};

export type StoredJob = JobDocument;

export type JobStore = {
	save(job: StoredJob): Promise<void>;
};

export type JobOptions = {
	type?: JobType;
	jobs?: JobStore;
	scenario?: string;
	dryRun?: boolean;
};

export type JobHandle = {
	id: string;
	status: () => JobStatus;
	logs: () => string[];
};

export type JobLog = (line: string, level?: FeedEvent["level"]) => void;

export type JobControl = {
	aborted: () => boolean;
	progress: (update: Partial<JobProgress>) => void;
};

type JobRecord = {
	state: JobState;
	error: string | null;
	abort: boolean;
	progress: JobProgress | null;
	cancelReason: CancelReason | null;
};

type ActiveJob = {
	id: string;
	type: JobType | null;
	record: JobRecord;
	created: string;
	jobs?: JobStore;
	scenario?: string;
	dryRun?: boolean;
	persist: Promise<void>;
};

const jobs = new Map<string, JobRecord>();
const activeJobs = new Map<string, ActiveJob>();

const emptyProgress: JobProgress = {
	model: null,
	scenario: null,
	unit: null,
	total: null,
	label: null,
};

export function startJob(
	work: (log: JobLog, control: JobControl) => Promise<void> | void,
	options: JobOptions = {},
): JobHandle {
	const id = randomUUID();
	const created = new Date().toISOString();
	const record: JobRecord = {
		state: JobState.Running,
		error: null,
		abort: false,
		progress: null,
		cancelReason: null,
	};
	jobs.set(id, record);
	activeJobs.set(id, {
		id,
		type: options.type ?? null,
		record,
		created,
		jobs: options.jobs,
		scenario: options.scenario,
		dryRun: options.dryRun,
		persist: Promise.resolve(),
	});
	const queue: string[] = [];
	const log: JobLog = (line, level = "info") => {
		queue.push(line);
		if (!line.trim()) {
			return;
		}
		publish({
			jobId: id,
			level,
			source: "process",
			kind: "text",
			summary: summaryLine(line),
			body: line.includes("\n") ? line : null,
			stack: null,
			keep: true,
		});
	};
	const control: JobControl = {
		aborted: () => record.abort,
		progress: (update) => {
			record.progress = { ...(record.progress ?? emptyProgress), ...update };
			publishStatus(id, record);
			queueProgressSave(id, log);
		},
	};
	publishStatus(id, record);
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

export function findActive(type?: JobType): {
	id: string;
	type: JobType | null;
} | null {
	for (const job of activeJobs.values()) {
		if (job.record.state !== JobState.Running) {
			continue;
		}
		if (type && job.type !== type) {
			continue;
		}
		return { id: job.id, type: job.type };
	}
	return null;
}

export function jobSnapshot(id: string): {
	state: JobState;
	error: string | null;
	progress: JobProgress | null;
	cancelReason: CancelReason | null;
	aborted: boolean;
} | null {
	const record = jobs.get(id);
	if (!record) {
		return null;
	}
	return {
		state: record.state,
		error: record.error,
		progress: record.progress,
		cancelReason: record.cancelReason,
		aborted: record.abort,
	};
}

async function runStoredJob(
	id: string,
	created: string,
	record: JobRecord,
	log: JobLog,
	control: JobControl,
	work: (log: JobLog, control: JobControl) => Promise<void> | void,
	options: JobOptions,
): Promise<void> {
	try {
		await persistJob(options, log, id, created, record, null);
		await work(log, control);
		if (record.state !== JobState.Running) {
			return;
		}
		const state = record.abort ? JobState.Cancelled : JobState.Finished;
		if (record.abort) {
			record.cancelReason = "user";
		}
		record.state = state;
		await waitForProgressSave(id);
		await persistJob(options, log, id, created, record, state);
		publishStatus(id, record);
	} catch (reason) {
		if (record.state !== JobState.Running) {
			return;
		}
		record.error = errorText(reason).trim() || "the request failed";
		record.cancelReason = "error";
		record.state = JobState.Error;
		await waitForProgressSave(id);
		await persistJob(options, log, id, created, record, JobState.Error);
		if (record.error) {
			publish({
				jobId: id,
				level: "error",
				source: "process",
				kind: "text",
				summary: record.error,
				body: null,
				stack: null,
				keep: true,
			});
		}
		publishStatus(id, record);
	} finally {
		activeJobs.delete(id);
	}
}

async function persistJob(
	options: JobOptions,
	log: (line: string) => void,
	id: string,
	created: string,
	record: JobRecord,
	state: JobState | null,
): Promise<void> {
	if (!options.jobs || !options.type) {
		return;
	}
	const updated = new Date().toISOString();
	const nextState = state ?? record.state;
	try {
		await options.jobs.save({
			_id: id,
			type: options.type,
			state: nextState,
			error: record.error,
			created,
			updated,
			finished:
				nextState === JobState.Running ? null : new Date().toISOString(),
			scenario: options.scenario ?? null,
			dry_run: options.dryRun === true,
			pid: process.pid,
			progress: record.progress,
			cancelReason: record.cancelReason,
		});
	} catch (error) {
		if (nextState === JobState.Running) {
			throw error;
		}
		log(`Failed to record job status: ${errorText(error)}`);
	}
}

async function waitForProgressSave(id: string): Promise<void> {
	const active = activeJobs.get(id);
	if (!active) {
		return;
	}
	await active.persist;
}

function queueProgressSave(id: string, log: JobLog): void {
	const active = activeJobs.get(id);
	if (!active?.jobs || !active.type) {
		return;
	}
	active.persist = active.persist
		.then(async () => {
			if (active.record.state !== JobState.Running) {
				return;
			}
			await persistJob(
				{
					type: active.type ?? undefined,
					jobs: active.jobs,
					scenario: active.scenario,
					dryRun: active.dryRun,
				},
				log,
				id,
				active.created,
				active.record,
				null,
			);
		})
		.catch((error: unknown) => {
			log(`Failed to record job progress: ${errorText(error)}`);
		});
}

export function cancelJob(handle: JobHandle): void {
	cancelJobById(handle.id);
}

export function cancelJobById(id: string): boolean {
	const record = jobs.get(id);
	if (record?.state !== JobState.Running) {
		return false;
	}
	record.abort = true;
	record.cancelReason = "user";
	publishStatus(id, record);
	return true;
}

function publishStatus(id: string, record: JobRecord): void {
	const state =
		record.abort && record.state === JobState.Running
			? "cancelling"
			: record.state;
	const body = JSON.stringify({
		state,
		model: record.progress?.model ?? null,
		scenario: record.progress?.scenario ?? null,
		unit: record.progress?.unit ?? null,
		total: record.progress?.total ?? null,
		label: record.progress?.label ?? null,
		error: record.error,
		cancelReason: record.cancelReason,
	});
	const event: Omit<FeedEvent, "id" | "time"> = {
		jobId: id,
		level: statusLevel(state),
		source: "process",
		kind: "status",
		summary: record.progress?.label || state,
		body,
		stack: null,
		keep: false,
	};
	publish(event);
}

function statusLevel(state: string): FeedEvent["level"] {
	if (state === "error") {
		return "error";
	}
	if (state === "cancelled" || state === "cancelling") {
		return "warn";
	}
	return "info";
}

function summaryLine(line: string): string {
	const text = line.trim();
	if (!text) {
		return "";
	}
	const first = text.split("\n")[0] ?? text;
	return first.length > 240 ? `${first.slice(0, 239)}…` : first;
}
