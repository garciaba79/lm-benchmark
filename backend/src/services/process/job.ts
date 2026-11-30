import { errorText } from "../utils.js";

export type JobState = "running" | "finished" | "error" | "cancelled";

export type JobStatus = {
	id: string;
	state: JobState;
	error: string | null;
	aborted: boolean;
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
let nextJobId = 1;

export function startJob(
	work: (
		log: (line: string) => void,
		control: JobControl,
	) => Promise<void> | void,
): JobHandle {
	const id = String(nextJobId);
	nextJobId += 1;
	const record: JobRecord = { state: "running", error: null, abort: false };
	jobs.set(id, record);
	const queue: string[] = [];
	const log = (line: string) => {
		queue.push(line);
	};
	const control: JobControl = {
		aborted: () => record.abort,
	};
	void Promise.resolve(work(log, control)).then(
		() => {
			if (record.state === "running") {
				record.state = record.abort ? "cancelled" : "finished";
			}
		},
		(reason: unknown) => {
			if (record.state !== "running") {
				return;
			}
			record.error = errorText(reason);
			record.state = "error";
		},
	);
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

export function cancelJob(handle: JobHandle): void {
	const record = jobs.get(handle.id);
	if (record?.state !== "running") {
		return;
	}
	record.abort = true;
}
