/**
 * Builds the evaluation provider from the settings document.
 * Grok, OpenAI, and Gemini share one client. Anthropic and LM Studio do not.
 */

import type { EvaluationProviderId } from "../../../shared/types/appSettings.js";
import { messages } from "../messages.js";
import { resolveEvaluationModel } from "../settings/modelList.js";
import { requireProviderKey, requireSettings } from "../settings/runtime.js";
import { anthropicJudge } from "./providers/anthropic.js";
import { providerEndpoint, providerSpec } from "./providers/catalog.js";
import { lmStudioContextLength, lmStudioJudge } from "./providers/lmStudio.js";
import { openAICompatibleJudge } from "./providers/openaiChat.js";
import type { Judge } from "./providers/types.js";
import { addUsage, blankUsage, usageSince } from "./scores.js";
import type { UsageCounts } from "./types.js";

export type { Judge };

type Log = (line: string) => void;

export type UsageLedger = {
	consume(): UsageCounts | null;
};

export type JudgeChoice = {
	provider?: EvaluationProviderId;
	model?: string;
};

export async function prepareJudge(
	dryRun: boolean,
	log: Log,
	choice?: JudgeChoice,
): Promise<Judge> {
	const settings = requireSettings();
	const provider = choice?.provider ?? settings.document.evaluation.provider;
	const spec = providerSpec(provider);
	const requested = choice?.model?.trim() ?? "";
	let model = requested;
	if (!requested) {
		try {
			model = await resolveEvaluationModel(provider, dryRun);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
	}
	const endpoint = providerEndpoint(provider, settings.lmStudio.baseUrl);
	log(messages.evaluate.provider(provider, spec.label));
	log(model ? messages.evaluate.model(model) : messages.evaluate.modelNotSet);
	if (endpoint) {
		log(messages.evaluate.baseUrl(endpoint));
	}
	if (provider === "lm_studio") {
		log(messages.evaluate.apiKey(settings.lmStudio.apiToken.length > 0));
	} else {
		let key = "";
		try {
			key = requireProviderKey(settings, provider, dryRun);
		} catch (error) {
			log(messages.evaluate.apiKey(false));
			const message = error instanceof Error ? error.message : String(error);
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
		log(messages.evaluate.apiKey(key.length > 0));
		if (!model && !dryRun) {
			const message = messages.settings.modelNotSet(spec.label);
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
		if (dryRun) {
			return dryRunJudge(provider, model);
		}
		if (spec.kind === "anthropic") {
			return anthropicJudge({
				model,
				apiKey: key,
				timeoutSeconds: settings.document.evaluation.timeoutSeconds,
				maxTokens: settings.document.evaluation.maxTokens,
			});
		}
		if (!spec.baseUrl) {
			const message =
				"No base URL was provided for the OpenAI-compatible provider.";
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
		return openAICompatibleJudge({
			provider,
			model,
			baseUrl: spec.baseUrl,
			apiKey: key,
			timeoutSeconds: settings.document.evaluation.timeoutSeconds,
			sendsSchema: spec.sendsSchema,
		});
	}
	if (!model && !dryRun) {
		const message = messages.settings.modelNotSet(spec.label);
		log(messages.evaluate.backendLoadFailed(message));
		throw new Error(message);
	}
	if (dryRun) {
		return dryRunJudge(provider, model);
	}
	const listed = await lmStudioContextLength(model);
	const contextLength =
		listed > 0 ? listed : settings.document.benchmark.defaultContextLength;
	return lmStudioJudge({
		model,
		baseUrl: settings.lmStudio.baseUrl,
		apiToken: settings.lmStudio.apiToken,
		timeoutSeconds: settings.document.evaluation.timeoutSeconds,
		contextLength,
	});
}

export function createUsageLedger(
	stored: UsageCounts | null,
	judge: Judge,
): UsageLedger {
	let usage = stored ? { ...stored } : null;
	const mark = judge.usage();
	const tracks = mark !== null;
	let cursor = mark ?? blankUsage();
	return {
		consume() {
			if (!tracks) {
				return usage ? { ...usage } : null;
			}
			const current = judge.usage() ?? blankUsage();
			const delta = usageSince(cursor, current);
			cursor = current;
			if (
				delta.requests > 0 ||
				delta.prompt_tokens > 0 ||
				delta.completion_tokens > 0 ||
				delta.total_tokens > 0
			) {
				usage = addUsage(usage ?? blankUsage(), delta);
			}
			return usage ? { ...usage } : null;
		},
	};
}

function dryRunJudge(provider: EvaluationProviderId, model: string): Judge {
	return {
		provider,
		model,
		prepare() {
			return Promise.resolve();
		},
		release() {
			return Promise.resolve();
		},
		generate() {
			return Promise.reject(new Error("Dry run does not call the provider."));
		},
		usage() {
			return null;
		},
	};
}
