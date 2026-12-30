import { consoleHeightLimits } from "shared/types";
import type { ConsoleMessage } from "../console/types.ts";

const storageKey = "lm-benchmark.console.buffer";
const heightKey = "lm-benchmark.console.heightPx";
const cacheLimit = 400;

export type CachedStatus = {
	tone: "ready" | "busy" | "warn" | "error";
	detail: string;
	/** ISO time when `detail` should leave the header. Empty when there is no detail. */
	detailUntil: string;
};

export type ConsoleCache = {
	messages: ConsoleMessage[];
	status: CachedStatus | null;
};

const emptyCache = (): ConsoleCache => ({
	messages: [],
	status: null,
});

export const readConsoleCache = (): ConsoleCache => {
	try {
		const raw = localStorage.getItem(storageKey);
		if (!raw) {
			return emptyCache();
		}
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") {
			return emptyCache();
		}
		const record = parsed as { messages?: unknown; status?: unknown };
		const messages = Array.isArray(record.messages)
			? record.messages.filter(isMessage).slice(-cacheLimit)
			: [];
		return {
			messages: messages.filter((message) => !message.dismissed),
			status: readStatus(record.status),
		};
	} catch {
		return emptyCache();
	}
};

export const readCachedConsoleHeight = (): number | null => {
	try {
		const raw = localStorage.getItem(heightKey);
		if (!raw) {
			return null;
		}
		const value = Number(raw);
		if (!Number.isFinite(value)) {
			return null;
		}
		const heightPx = Math.round(value);
		if (
			heightPx < consoleHeightLimits.min ||
			heightPx > consoleHeightLimits.max
		) {
			return null;
		}
		return heightPx;
	} catch {
		return null;
	}
};

export const writeCachedConsoleHeight = (heightPx: number): void => {
	try {
		localStorage.setItem(heightKey, String(heightPx));
	} catch {
		// The browser can refuse storage. The next settings load still sets the height.
	}
};

export const writeConsoleCache = (cache: ConsoleCache): void => {
	const messages = cache.messages
		.filter((message) => !message.dismissed)
		.slice(-cacheLimit);
	const payload = JSON.stringify({ messages, status: cache.status });
	try {
		localStorage.setItem(storageKey, payload);
	} catch {
		const shorter = JSON.stringify({
			messages: messages.slice(-Math.ceil(messages.length / 2)),
			status: cache.status,
		});
		try {
			localStorage.setItem(storageKey, shorter);
		} catch {
			localStorage.removeItem(storageKey);
		}
	}
};

const isMessage = (value: unknown): value is ConsoleMessage => {
	if (!value || typeof value !== "object") {
		return false;
	}
	const message = value as Partial<ConsoleMessage>;
	return (
		typeof message.id === "string" &&
		typeof message.timestamp === "string" &&
		typeof message.text === "string" &&
		typeof message.level === "string" &&
		typeof message.source === "string" &&
		typeof message.kind === "string"
	);
};

const readStatus = (value: unknown): CachedStatus | null => {
	if (!value || typeof value !== "object") {
		return null;
	}
	const status = value as Partial<CachedStatus>;
	if (
		status.tone !== "ready" &&
		status.tone !== "busy" &&
		status.tone !== "warn" &&
		status.tone !== "error"
	) {
		return null;
	}
	if (typeof status.detail !== "string") {
		return null;
	}
	const detailUntil =
		typeof status.detailUntil === "string" ? status.detailUntil : "";
	const until = Date.parse(detailUntil);
	if (
		status.detail &&
		detailUntil &&
		!Number.isNaN(until) &&
		until <= Date.now()
	) {
		return { tone: status.tone, detail: "", detailUntil: "" };
	}
	return { tone: status.tone, detail: status.detail, detailUntil };
};
