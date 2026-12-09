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

export const statusFromFrame = (frame: FeedFrame): CachedStatus | null => {
	if (frame.kind !== "status" || !frame.body) {
		return null;
	}
	try {
		const body: unknown = JSON.parse(frame.body);
		if (!body || typeof body !== "object") {
			return null;
		}
		const record = body as { state?: unknown; label?: unknown };
		const state = typeof record.state === "string" ? record.state : "";
		const label = typeof record.label === "string" ? record.label : "";
		return { tone: toneFor(state), detail: label };
	} catch {
		return null;
	}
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
