/**
 * The one settings document in the `settings` collection.
 * Secret fields are ciphertext. The public Settings page payload is `settings.ts`.
 */

export const evaluationProviderIds = [
	"grok_api",
	"openai",
	"gemini",
	"anthropic",
	"lm_studio",
] as const;

export type EvaluationProviderId = (typeof evaluationProviderIds)[number];

export const cloudProviderIds = [
	"grok_api",
	"openai",
	"gemini",
	"anthropic",
] as const;

export type CloudProviderId = (typeof cloudProviderIds)[number];

export const colorModes = ["light", "dark", "auto"] as const;

export type ColorMode = (typeof colorModes)[number];

export const consoleThemes = ["light", "dark", "match"] as const;

export type ConsoleTheme = (typeof consoleThemes)[number];

export const consoleFilters = ["info", "errors", "both"] as const;

export type ConsoleFilterSetting = (typeof consoleFilters)[number];

export interface ConsoleSourceSettings {
	frontend: boolean;
	backend: boolean;
	process: boolean;
}

/** Options for the console panel. The console reads this object. It does not load it. */
export interface ConsoleSettings {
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
	filter: ConsoleFilterSetting;
	/** Seconds to keep the last job progress line in the header. */
	progressHoldSeconds: number;
	/** When false, the UI stops the event stream, notification pull, and health poll. */
	messenger: boolean;
	healthSeconds: number;
	notificationSeconds: number;
	jobCheckSeconds: number;
	jobWaitMs: number;
	logCheckMs: number;
	sources: ConsoleSourceSettings;
}

export const defaultConsoleSettings: ConsoleSettings = {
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
	filter: "both",
	progressHoldSeconds: 300,
	messenger: true,
	healthSeconds: 20,
	notificationSeconds: 3,
	jobCheckSeconds: 1,
	jobWaitMs: 500,
	logCheckMs: 500,
	sources: {
		frontend: true,
		backend: true,
		process: true,
	},
};

export const settingsDocumentName = "app";

/**
 * Inclusive bounds shared by the Settings page and the settings API.
 * Batch size is how many transcripts one evaluation request scores.
 * Timeouts are one request, in seconds. Max tokens is sent only to Anthropic.
 */
export const settingsNumberLimits = {
	batchSize: { min: 1, max: 100 },
	timeoutSeconds: { min: 1, max: 3600 },
	maxTokens: { min: 1, max: 128000 },
	chatTimeoutSeconds: { min: 1, max: 3600 },
} as const;

/** Inclusive bounds for the console messenger timers. */
export const consoleTimerLimits = {
	healthSeconds: { min: 5, max: 120 },
	notificationSeconds: { min: 1, max: 60 },
	jobCheckSeconds: { min: 1, max: 30 },
	jobWaitMs: { min: 250, max: 5000 },
	logCheckMs: { min: 200, max: 5000 },
} as const;

/**
 * Stored console log height. The default is also the minimum.
 * The page may show a smaller height when 80% of the window is below the saved value.
 */
export const consoleHeightLimits = {
	min: 280,
	max: 1800,
} as const;

/** AES-256-GCM ciphertext. `null` means the secret is not set. */
export interface SecretCipher {
	v: 1;
	iv: string;
	tag: string;
	ciphertext: string;
}

export interface ProviderSettings {
	apiKey: SecretCipher | null;
	model: string;
}

export interface AppSettingsDocument {
	_id: string;
	name: typeof settingsDocumentName;
	updated: string;
	appearance: {
		colorMode: ColorMode;
	};
	language: "en";
	evaluation: {
		provider: EvaluationProviderId;
		batchSize: number;
		timeoutSeconds: number;
		maxTokens: number;
	};
	providers: Record<CloudProviderId, ProviderSettings>;
	lmStudio: {
		baseUrl: string;
		apiToken: SecretCipher | null;
		evaluationModel: string;
		summaryModel: string;
	};
	benchmark: {
		chatTimeoutSeconds: number;
		defaultContextLength: number;
		installedRamGb: number;
		installedVramGb: number;
		ramSpillThresholdPercent: number;
		showDryRun: boolean;
	};
	deletion: {
		retentionDays: number;
	};
	console: ConsoleSettings;
	/** Copied into a scenario created in the app. Existing scenarios keep their own prompt. */
	defaultSystemPrompt: string;
}
