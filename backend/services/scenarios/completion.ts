import { type ScenarioCompletion, ScenarioStatus } from "./types.js";

export function completionFromMtimes(
	mtimesMs: readonly (number | null)[],
): ScenarioCompletion {
	if (mtimesMs.length === 0) {
		return { status: ScenarioStatus.None, lastRun: null };
	}
	let present = 0;
	let newest: number | null = null;
	for (const value of mtimesMs) {
		if (value === null) {
			continue;
		}
		present += 1;
		if (newest === null || value > newest) {
			newest = value;
		}
	}
	if (present === 0 || newest === null) {
		return { status: ScenarioStatus.None, lastRun: null };
	}
	const status =
		present === mtimesMs.length
			? ScenarioStatus.Complete
			: ScenarioStatus.Partial;
	return { status, lastRun: formatLastRun(newest) };
}

function formatLastRun(mtimeMs: number): string {
	const date = new Date(mtimeMs);
	const pad = (value: number) => String(value).padStart(2, "0");
	const month = pad(date.getMonth() + 1);
	const day = pad(date.getDate());
	const hour = pad(date.getHours());
	const minute = pad(date.getMinutes());
	return `${date.getFullYear()}-${month}-${day} ${hour}:${minute}`;
}
