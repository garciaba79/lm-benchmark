import { errorText } from "../utils.js";

export type JobState = "running" | "finished" | "error";

export type JobStatus = {
	id: string;
	state: JobState;
	error: string | null;
};

export type JobHandle = {
	id: string;
	status: () => JobStatus;
	logs: () => string[];
};

let nextJobId = 1;

export function startJob(
	work: (log: (line: string) => void) => Promise<void>,
): JobHandle {
	const id = String(nextJobId);
	nextJobId += 1;
	const queue: string[] = [];
	let state: JobState = "running";
	let error: string | null = null;
	const log = (line: string) => {
		queue.push(line);
	};
	void work(log).then(
		() => {
			state = "finished";
		},
		(reason: unknown) => {
			error = errorText(reason);
			state = "error";
		},
	);
	return {
		id,
		status: () => ({ id, state, error }),
		logs: () => queue.splice(0, queue.length),
	};
}
