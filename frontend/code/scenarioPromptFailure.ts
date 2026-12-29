import { reportConsoleError } from "./consoleReport.ts";

/** One console notification for a failed scenario prompt write. */
export const reportScenarioPromptFailure = (title: string): void => {
	const text = title.trim() || "The scenario prompt could not be saved.";
	void fetch("/api/notifications", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ level: "error", title: text, source: "settings" }),
	}).catch(() => {
		reportConsoleError(new Error(text));
	});
};
