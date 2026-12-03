import type { DocumentId } from "./common.js";

export enum JobState {
	Running = "running",
	Finished = "finished",
	Error = "error",
	Cancelled = "cancelled",
}

export enum JobType {
	Benchmark = "benchmark",
	Evaluate = "evaluate",
}

/** One benchmark or evaluate run, including a dry run. */
export interface JobDocument {
	_id: DocumentId;
	type: JobType;
	state: JobState;
	error: string | null;
	created: string;
	updated: string;
	finished: string | null;
	scenario: string | null;
	dry_run: boolean;
}
