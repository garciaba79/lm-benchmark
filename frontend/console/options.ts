import type { ConsoleOptions } from "./types.ts";

/** Same numbers as `defaultConsoleSettings` in shared/types. */
export const defaultConsoleOptions: ConsoleOptions = {
	theme: "dark",
	heightPx: 280,
	keepLast: 10,
	maxLength: 240,
	titleLength: 80,
	showTimestamps: true,
	fontSize: 12.5,
	autoScroll: true,
	showErrors: true,
	showStacks: true,
	sources: {
		frontend: true,
		backend: true,
		process: true,
	},
};
