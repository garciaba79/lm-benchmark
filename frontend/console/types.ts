/**
 * Generic console types. This folder does not know about app settings or jobs.
 */

export type ConsoleLevel = "info" | "warn" | "error" | "debug" | "running";

export type ConsoleKind = "text" | "markdown" | "json" | "think" | "status";

export type ConsoleFilter = "info" | "errors" | "both";

export type ConsoleSection = "info" | "errors";

export type ConsoleTheme = "light" | "dark";

export type ConsoleTone = "ready" | "busy" | "warn" | "error";

export type ConsoleMessage = {
	id: string;
	timestamp: string;
	level: ConsoleLevel;
	source: string;
	kind: ConsoleKind;
	text: string;
	body?: string;
	stack?: string;
	bodyOmitted?: boolean;
	dismissed?: boolean;
	jobId?: string | null;
};

export type ConsoleStatus = {
	tone: ConsoleTone;
	word: string;
	detail: string;
};

export type ConsoleSourceOptions = {
	frontend: boolean;
	backend: boolean;
	process: boolean;
};

export type ConsoleOptions = {
	theme: ConsoleTheme;
	heightPx: number;
	keepLast: number;
	maxLength: number;
	titleLength: number;
	showTimestamps: boolean;
	fontSize: number;
	autoScroll: boolean;
	showErrors: boolean;
	showStacks: boolean;
	sources: ConsoleSourceOptions;
};

export type ConsoleLabels = {
	label: string;
	clear: string;
	clearAll: string;
	copy: string;
	copied: string;
	info: string;
	errors: string;
	both: string;
	filter: string;
	earlier: (count: number) => string;
	expandBlock: string;
	collapseBlock: string;
	jumpToLatest: string;
	empty: string;
	expand: string;
	collapse: string;
	clearNeedsSection: string;
	log: string;
	notifications: string;
	channel: string;
	clearNotifications: string;
	emptyNotifications: string;
	deleteNotification: (title: string) => string;
	unseen: (count: number) => string;
	resize: string;
	resetHeight: string;
};
