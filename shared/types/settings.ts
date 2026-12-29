/**
 * Public settings snapshot and model list served to the Settings page.
 * Secret values are never included. Callers get presence and public targets.
 */

import type {
	ColorMode,
	ConsoleSettings,
	EvaluationProviderId,
} from "./appSettings.js";

export type SettingsPresence = "configured" | "missing" | "invalid";

export interface SettingsProviderStatus {
	id: EvaluationProviderId;
	label: string;
	presence: "configured" | "missing";
	active: boolean;
	endpoint: string;
	model: string;
}

export interface SettingsEvaluationStatus {
	providerId: EvaluationProviderId;
	providerLabel: string;
	model: string;
	batchSize: number;
	timeoutSeconds: number;
	maxTokens: number;
	endpoint: string;
}

export interface SettingsLmStudioStatus {
	url: string;
	presence: SettingsPresence;
	tokenPresence: "configured" | "missing";
	evaluationModel: string;
	summaryModel: string;
}

export interface SettingsBenchmarkStatus {
	chatTimeoutSeconds: number;
	defaultContextLength: number;
	installedRamGb: number;
	installedVramGb: number;
	ramSpillThresholdPercent: number;
	showDryRun: boolean;
}

export interface SettingsMongoStatus {
	presence: "configured" | "missing";
	host: string;
	database: string;
}

export interface SettingsStatus {
	appearance: {
		colorMode: ColorMode;
	};
	language: "en";
	evaluation: SettingsEvaluationStatus;
	providers: SettingsProviderStatus[];
	lmStudio: SettingsLmStudioStatus;
	benchmark: SettingsBenchmarkStatus;
	deletion: {
		retentionDays: number;
		markedCount: number;
	};
	mongodb: SettingsMongoStatus;
	console: ConsoleSettings;
}

export interface SettingsModelChoice {
	id: string;
	suggested: boolean;
}

export interface SettingsModelList {
	provider: EvaluationProviderId;
	role: "evaluation" | "summary";
	models: SettingsModelChoice[];
	selected: string;
	suggested: string;
}

/** Default system prompt stored on the settings document. */
export interface ScenarioPromptPayload {
	prompt: string;
}
