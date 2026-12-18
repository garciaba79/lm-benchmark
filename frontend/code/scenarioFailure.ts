import { reportConsoleError } from "./consoleReport.ts";

/** One console notification for a failed scenario write. */
export const reportScenarioFailure = (title: string): void => {
	const text = title.trim() || "The scenario could not be saved.";
	void fetch("/api/notifications", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ level: "error", title: text, source: "scenarios" }),
	}).catch(() => {
		reportConsoleError(new Error(text));
	});
};
