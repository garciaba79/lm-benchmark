import type { FeedFrame } from "shared/types";
import type { ConsoleMessage } from "../console/types.ts";
import type { CachedStatus } from "./consoleCache.ts";

export const messageFromFrame = (frame: FeedFrame): ConsoleMessage | null => {
	if (frame.kind === "status") {
		return null;
	}
	return {
		id: frame.id,
		timestamp: frame.time,
		level: frame.level,
		source: frame.source,
		kind: frame.kind,
		text: frame.summary,
		body: frame.body ?? undefined,
		stack: frame.stack ?? undefined,
		bodyOmitted: frame.bodyOmitted,
		jobId: frame.jobId,
	};
};

export const statusFromFrame = (
	frame: FeedFrame,
): { tone: CachedStatus["tone"]; detail: string } | null => {
	if (frame.kind !== "status" || !frame.body) {
		return null;
	}
	try {
		const body: unknown = JSON.parse(frame.body);
		if (!body || typeof body !== "object") {
			return null;
		}
		const record = body as {
			state?: unknown;
			model?: unknown;
			scenario?: unknown;
			unit?: unknown;
			total?: unknown;
		};
		const state = typeof record.state === "string" ? record.state : "";
		return { tone: toneFor(state), detail: progressDetail(record) };
	} catch {
		return null;
	}
};

/** Model or scenario, then unit/total. Empty when the frame has no job progress. */
export const progressDetail = (record: {
	model?: unknown;
	scenario?: unknown;
	unit?: unknown;
	total?: unknown;
}): string => {
	const unit = readCount(record.unit);
	const total = readCount(record.total);
	if (unit === null || total === null) {
		return "";
	}
	const model = readName(record.model);
	const scenario = readName(record.scenario);
	const name = model || scenario;
	if (!name) {
		return "";
	}
	return `${name} · ${unit}/${total}`;
};

const readName = (value: unknown): string => {
	if (typeof value !== "string") {
		return "";
	}
	return value.trim();
};

const readCount = (value: unknown): number | null => {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		return null;
	}
	return value;
};

export const isFeedFrame = (value: unknown): value is FeedFrame => {
	if (!value || typeof value !== "object") {
		return false;
	}
	const frame = value as Partial<FeedFrame>;
	return (
		typeof frame.id === "string" &&
		typeof frame.time === "string" &&
		typeof frame.summary === "string" &&
		typeof frame.level === "string" &&
		typeof frame.kind === "string" &&
		typeof frame.source === "string" &&
		typeof frame.bodyOmitted === "boolean"
	);
};

const toneFor = (state: string): CachedStatus["tone"] => {
	if (state === "running" || state === "cancelling") {
		return "busy";
	}
	if (state === "error") {
		return "error";
	}
	if (state === "cancelled") {
		return "warn";
	}
	return "ready";
};
