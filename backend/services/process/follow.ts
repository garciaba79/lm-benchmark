import { JobState } from "../../../shared/types/job.js";
import type { JobHandle } from "./job.js";

const pollIntervalMs = 1000;

export async function follow(handle: JobHandle): Promise<number> {
	let printed = false;
	for (;;) {
		await Promise.resolve();
		printed = printLogs(handle) || printed;
		const status = handle.status();
		if (status.state === JobState.Running) {
			await delay(pollIntervalMs);
			continue;
		}
		printed = printLogs(handle) || printed;
		if (status.state === JobState.Error && status.error && !printed) {
			console.log(status.error);
		}
		if (status.state === JobState.Finished) {
			return 0;
		}
		if (status.state === JobState.Cancelled) {
			return 130;
		}
		return 1;
	}
}

function printLogs(handle: JobHandle): boolean {
	const lines = handle.logs();
	for (const line of lines) {
		console.log(line);
	}
	return lines.length > 0;
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
