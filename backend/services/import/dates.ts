/**
 * Dates stored in the file tree.
 *
 * Transcripts use a locale stamp such as "11/22/2026, 03:00:03 AM".
 * Scenario rows use "2026-11-22 03:12". Newer JSON uses ISO-8601.
 * Evaluation indexes store Unix seconds in `updated`.
 */

const localeStamp =
	/^(\d{1,2})\/(\d{1,2})\/(\d{4}),\s+(\d{1,2}):(\d{2}):(\d{2})\s*([AP]M)$/i;
const dateMinute = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

export function parseDate(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value > 1_000_000_000_000 ? value : value * 1000;
	}
	if (typeof value !== "string") {
		return null;
	}
	const text = value.trim();
	if (!text) {
		return null;
	}
	const locale = localeStamp.exec(text);
	if (locale) {
		return localTime(
			Number(locale[3]),
			Number(locale[1]),
			Number(locale[2]),
			clockHour(Number(locale[4]), locale[7] ?? "AM"),
			Number(locale[5]),
			Number(locale[6]),
		);
	}
	const minute = dateMinute.exec(text);
	if (minute && !text.endsWith("Z") && !text.includes("+")) {
		return localTime(
			Number(minute[1]),
			Number(minute[2]),
			Number(minute[3]),
			Number(minute[4]),
			Number(minute[5]),
			minute[6] ? Number(minute[6]) : 0,
		);
	}
	const parsed = Date.parse(text);
	return Number.isFinite(parsed) ? parsed : null;
}

export function calendarDay(millis: number): string {
	const date = new Date(millis);
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

export function isoFromMillis(millis: number): string {
	return new Date(millis).toISOString();
}

export function versionMillis(document: Record<string, unknown>): number {
	const created = parseDate(document.created);
	if (created !== null) {
		return created;
	}
	const lastRun = parseDate(document.last_run);
	if (lastRun !== null) {
		return lastRun;
	}
	const runTime = parseDate(document.run_time);
	if (runTime !== null) {
		return runTime;
	}
	if (
		typeof document.finished_ms === "number" &&
		Number.isFinite(document.finished_ms)
	) {
		return document.finished_ms;
	}
	const updated = document.updated;
	if (typeof updated === "number" && updated > 1_000_000_000) {
		return updated > 1_000_000_000_000 ? updated : updated * 1000;
	}
	const id = document._id;
	if (
		id &&
		typeof id === "object" &&
		"getTimestamp" in id &&
		typeof id.getTimestamp === "function"
	) {
		return id.getTimestamp().getTime();
	}
	return 0;
}

export function pickNewest<T extends Record<string, unknown>>(
	documents: readonly T[],
): T | null {
	let best: T | null = null;
	for (const document of documents) {
		if (!best || newerThan(document, best)) {
			best = document;
		}
	}
	return best;
}

export function pickNewestBy<T extends Record<string, unknown>>(
	documents: readonly T[],
	keyOf: (document: T) => string,
): T[] {
	const grouped = new Map<string, T>();
	for (const document of documents) {
		const key = keyOf(document);
		if (!key) {
			continue;
		}
		const current = grouped.get(key);
		if (!current || newerThan(document, current)) {
			grouped.set(key, document);
		}
	}
	return [...grouped.values()];
}

function newerThan(
	candidate: Record<string, unknown>,
	current: Record<string, unknown>,
): boolean {
	const candidateTime = versionMillis(candidate);
	const currentTime = versionMillis(current);
	if (candidateTime !== currentTime) {
		return candidateTime > currentTime;
	}
	return candidate.source !== "file" && current.source === "file";
}

function localTime(
	year: number,
	month: number,
	day: number,
	hour: number,
	minute: number,
	second: number,
): number | null {
	if (
		!validPart(year, 1, 9999) ||
		!validPart(month, 1, 12) ||
		!validPart(day, 1, 31) ||
		!validPart(hour, 0, 23) ||
		!validPart(minute, 0, 59) ||
		!validPart(second, 0, 59)
	) {
		return null;
	}
	return new Date(year, month - 1, day, hour, minute, second).getTime();
}

function clockHour(hour: number, meridian: string): number {
	const normalized = meridian.toUpperCase();
	if (normalized === "AM") {
		return hour === 12 ? 0 : hour;
	}
	return hour === 12 ? 12 : hour + 12;
}

function validPart(value: number, min: number, max: number): boolean {
	return Number.isInteger(value) && value >= min && value <= max;
}
