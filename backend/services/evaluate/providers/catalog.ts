/**
 * Evaluation providers. Base URLs and the Grok suggestion live here.
 * The model that runs is the id saved on the settings document.
 */

import type { EvaluationProviderId } from "../../../../shared/types/appSettings.js";

export const anthropicMessagesUrl = "https://api.anthropic.com/v1/messages";

export type ProviderKind = "openai" | "anthropic" | "lm_studio";

export type ProviderSpec = {
	id: EvaluationProviderId;
	label: string;
	kind: ProviderKind;
	baseUrl: string | null;
	suggestion: string;
	sendsSchema: boolean;
};

export const providerCatalog = {
	grok_api: {
		id: "grok_api",
		label: "Grok",
		kind: "openai",
		baseUrl: "https://api.x.ai/v1",
		suggestion: "grok-4.3",
		sendsSchema: true,
	},
	openai: {
		id: "openai",
		label: "OpenAI",
		kind: "openai",
		baseUrl: "https://api.openai.com/v1",
		suggestion: "",
		sendsSchema: true,
	},
	gemini: {
		id: "gemini",
		label: "Gemini",
		kind: "openai",
		baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
		suggestion: "",
		sendsSchema: false,
	},
	anthropic: {
		id: "anthropic",
		label: "Anthropic",
		kind: "anthropic",
		baseUrl: null,
		suggestion: "",
		sendsSchema: false,
	},
	lm_studio: {
		id: "lm_studio",
		label: "LM Studio",
		kind: "lm_studio",
		baseUrl: null,
		suggestion: "",
		sendsSchema: false,
	},
} as const satisfies Record<EvaluationProviderId, ProviderSpec>;

export const providerList = [
	providerCatalog.grok_api,
	providerCatalog.openai,
	providerCatalog.gemini,
	providerCatalog.anthropic,
	providerCatalog.lm_studio,
] as const;

export function providerSpec(id: EvaluationProviderId): ProviderSpec {
	return providerCatalog[id];
}

export function providerEndpoint(
	id: EvaluationProviderId,
	lmStudioUrl: string,
): string {
	if (id === "anthropic") {
		return anthropicMessagesUrl;
	}
	if (id === "lm_studio") {
		return lmStudioUrl;
	}
	return providerCatalog[id].baseUrl ?? "";
}
