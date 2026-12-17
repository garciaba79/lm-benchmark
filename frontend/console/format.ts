import type {
	ConsoleFilter,
	ConsoleLevel,
	ConsoleMessage,
	ConsoleOptions,
	ConsoleSection,
} from "./types.ts";

const knownSources = ["frontend", "backend", "process"] as const;

export const visibleMessages = (
	messages: ConsoleMessage[],
	options: Pick<ConsoleOptions, "showErrors" | "sources">,
	filter: ConsoleFilter,
): ConsoleMessage[] => {
	return messages.filter((message) => {
		if (message.dismissed || message.kind === "status") {
			return false;
		}
		if (!sourceVisible(message.source, options.sources)) {
			return false;
		}
		if (
			!options.showErrors &&
			(message.level === "error" || message.level === "warn")
		) {
			return false;
		}
		return matchesFilter(message.level, filter);
	});
};

export const matchesFilter = (
	level: ConsoleLevel,
	filter: ConsoleFilter,
): boolean => {
	if (filter === "both") {
		return true;
	}
	if (filter === "info") {
		return level === "info" || level === "debug" || level === "running";
	}
	return level === "warn" || level === "error";
};

export const inSection = (
	level: ConsoleLevel,
	section: ConsoleSection,
): boolean => {
	return matchesFilter(level, section);
};

export const splitTail = (
	messages: ConsoleMessage[],
	keepLast: number,
): { earlier: ConsoleMessage[]; recent: ConsoleMessage[] } => {
	const count = Math.max(1, keepLast);
	if (messages.length <= count) {
		return { earlier: [], recent: messages };
	}
	return {
		earlier: messages.slice(0, -count),
		recent: messages.slice(-count),
	};
};

export const titleLine = (
	messages: ConsoleMessage[],
	titleLength: number,
	empty: string,
): string => {
	for (let index = messages.length - 1; index >= 0; index -= 1) {
		const text = messages[index]?.text.trim() ?? "";
		if (!text) {
			continue;
		}
		if (text.length <= titleLength) {
			return text;
		}
		return `${text.slice(0, Math.max(1, titleLength - 1))}…`;
	}
	return empty;
};

export const clockTime = (iso: string): string => {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return "";
	}
	return date.toLocaleTimeString(undefined, {
		hour12: false,
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	});
};

export const isFoldable = (
	message: ConsoleMessage,
	maxLength: number,
): boolean => {
	if (
		message.kind === "think" ||
		message.kind === "json" ||
		message.kind === "markdown"
	) {
		return true;
	}
	if (message.stack || message.bodyOmitted) {
		return true;
	}
	const size = message.text.length + (message.body?.length ?? 0);
	return size > maxLength;
};

export const copyText = (
	messages: ConsoleMessage[],
	expanded: ReadonlySet<string>,
	showTimestamps: boolean,
	showStacks: boolean,
): string => {
	return messages
		.map((message) => {
			const time = showTimestamps ? clockTime(message.timestamp) : "";
			const open = expanded.has(message.id);
			const parts = [time, message.text].filter((part) => part.length > 0);
			const lines = [parts.join(" ")];
			if (open && message.body) {
				lines.push(message.body);
			}
			if (open && showStacks && message.stack) {
				lines.push(message.stack);
			}
			return lines.join("\n");
		})
		.join("\n");
};

const sourceVisible = (
	source: string,
	sources: ConsoleOptions["sources"],
): boolean => {
	if (source === "frontend") {
		return sources.frontend;
	}
	if (source === "backend") {
		return sources.backend;
	}
	if (source === "process") {
		return sources.process;
	}
	return knownSources.some((name) => sources[name]);
};
