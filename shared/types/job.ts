import type { DocumentId } from "./common.js";

export enum JobState {
	Running = "running",
	Finished = "finished",
	Error = "error",
	Cancelled = "cancelled",
}

export enum JobType {
	Models = "models",
	Scenarios = "scenarios",
	Benchmark = "benchmark",
	Evaluate = "evaluate",
	Import = "import",
	Export = "export",
}

export const cancelReasons = ["user", "timeout", "error"] as const;

export type CancelReason = (typeof cancelReasons)[number];

/** Latest place in a run. Replaced in place. Progress ticks are not a history. */
export interface JobProgress {
	model: string | null;
	scenario: string | null;
	unit: number | null;
	total: number | null;
	label: string | null;
}

/** One workflow run, including a dry run. */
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
	/** Process that started the run. Missing on documents written before this field. */
	pid?: number;
	progress: JobProgress | null;
	cancelReason: CancelReason | null;
}
