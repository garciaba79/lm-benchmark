/**
 * One busy check for actions that would change a running workflow.
 *
 * The API process keeps the job in memory. A shell records the same run
 * in MongoDB with its process id. A stored run counts only while that
 * process is still alive. A document with no process id does not lock
 * the app, so an older stuck row stays out of the way.
 */

import { runningJob } from "../../db/jobs.js";
import { messages } from "../messages.js";
import { findActive } from "./job.js";

export class WorkflowBusyError extends Error {
	constructor() {
		super(messages.jobs.busy);
		this.name = "WorkflowBusyError";
	}
}

export async function assertWorkflowIdle(): Promise<void> {
	if (findActive()) {
		throw new WorkflowBusyError();
	}
	if (await runningJob()) {
		throw new WorkflowBusyError();
	}
}
