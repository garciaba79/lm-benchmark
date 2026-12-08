/**
 * Read-only settings snapshot served to the Settings page.
 * Secret values are never included. Callers get presence and public targets.
 */

export type SettingsPresence = "configured" | "missing" | "invalid";

export type SettingsOverride = "none" | "set" | "invalid";

export type SettingsEndpointSource = "default" | "override" | "fixed";

export interface SettingsProviderStatus {
	id: string;
	label: string;
	keyName: string;
	presence: "configured" | "missing";
	active: boolean;
	endpoint: string;
}

export interface SettingsJudgeStatus {
	backendId: string;
	backendLabel: string;
	model: string;
	batchSize: number;
	timeoutSeconds: number;
	maxTokens: number;
	endpoint: string;
	endpointSource: SettingsEndpointSource;
	override: SettingsOverride;
}

export interface SettingsLmStudioStatus {
	url: string;
	source: "default" | "environment";
	presence: SettingsPresence;
	tokenPresence: "configured" | "missing";
}

export interface SettingsMongoStatus {
	presence: "configured" | "missing";
	host: string;
	database: string;
}

export interface SettingsStatus {
	judge: SettingsJudgeStatus;
	providers: SettingsProviderStatus[];
	lmStudio: SettingsLmStudioStatus;
	mongodb: SettingsMongoStatus;
	helperModel: string;
}
