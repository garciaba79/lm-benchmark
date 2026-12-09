import type { ConsoleMessage } from "../console/types.ts";

type Reporter = (message: ConsoleMessage) => void;

let reporter: Reporter | null = null;
const waiting: ConsoleMessage[] = [];

export const setConsoleReporter = (next: Reporter | null): void => {
	reporter = next;
	if (!next) {
		return;
	}
	const queued = waiting.splice(0, waiting.length);
	for (const message of queued) {
		next(message);
	}
};

export const reportConsoleMessage = (message: ConsoleMessage): void => {
	if (reporter) {
		reporter(message);
		return;
	}
	waiting.push(message);
};

export const reportConsoleError = (error: unknown, stack?: string): void => {
	const text = error instanceof Error ? error.message : String(error);
	const trace =
		stack || (error instanceof Error ? error.stack : undefined) || undefined;
	reportConsoleMessage({
		id: crypto.randomUUID(),
		timestamp: new Date().toISOString(),
		level: "error",
		source: "frontend",
		kind: "text",
		text: text || "Something went wrong.",
		stack: trace,
	});
};
