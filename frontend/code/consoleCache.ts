import type { ConsoleMessage } from "../console/types.ts";

const storageKey = "lm-benchmark.console.buffer";
const cacheLimit = 400;

export type CachedStatus = {
	tone: "ready" | "busy" | "warn" | "error";
	detail: string;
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
			status: isStatus(record.status) ? record.status : null,
		};
	} catch {
		return emptyCache();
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

const isStatus = (value: unknown): value is CachedStatus => {
	if (!value || typeof value !== "object") {
		return false;
	}
	const status = value as Partial<CachedStatus>;
	return (
		(status.tone === "ready" ||
			status.tone === "busy" ||
			status.tone === "warn" ||
			status.tone === "error") &&
		typeof status.detail === "string"
	);
};
