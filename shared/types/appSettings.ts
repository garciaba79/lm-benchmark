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

export const settingsDocumentName = "app";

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
	};
}
