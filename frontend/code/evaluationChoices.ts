import type { EvaluationProviderId, SettingsStatus } from "shared/types";
import { evaluationProviderIds } from "shared/types";

export interface EvaluationChoice {
	provider: EvaluationProviderId;
	model: string;
	label: string;
}

const providerLabels: Record<string, string> = {
	grok_api: "Grok",
	openai: "OpenAI",
	gemini: "Gemini",
	anthropic: "Anthropic",
	lm_studio: "LM Studio",
};

export const evaluationChoiceLabel = (
	provider: string,
	model: string,
): string => {
	const name = providerLabels[provider] ?? provider;
	return `${name} · ${model}`;
};

export const choiceValue = (provider: string, model: string): string => {
	return `${provider}::${encodeURIComponent(model)}`;
};

export const parseChoiceValue = (
	value: string,
): { provider: string; model: string } | null => {
	const split = value.indexOf("::");
	if (split <= 0) {
		return null;
	}
	const provider = value.slice(0, split);
	let model = value.slice(split + 2);
	try {
		model = decodeURIComponent(model);
	} catch {
		return null;
	}
	if (!provider || !model) {
		return null;
	}
	return { provider, model };
};

export const savedEvaluationChoices = (
	status: SettingsStatus | null,
): EvaluationChoice[] => {
	if (!status) {
		return [];
	}
	const choices: EvaluationChoice[] = [];
	for (const provider of status.providers) {
		const model = provider.model.trim();
		if (provider.presence !== "configured" || !model) {
			continue;
		}
		if (!isProvider(provider.id)) {
			continue;
		}
		choices.push({
			provider: provider.id,
			model,
			label: evaluationChoiceLabel(provider.id, model),
		});
	}
	return choices;
};

export const defaultEvaluationChoice = (
	choices: readonly EvaluationChoice[],
	status: SettingsStatus | null,
): EvaluationChoice | null => {
	const active = status?.evaluation.providerId;
	const match = choices.find((choice) => choice.provider === active);
	return match ?? choices[0] ?? null;
};

export const isProvider = (value: string): value is EvaluationProviderId => {
	return evaluationProviderIds.includes(value as EvaluationProviderId);
};

export const evaluationPath = (
	scenarioId: string,
	provider: string,
	model: string,
): string => {
	return `/evaluations/${encodeURIComponent(scenarioId)}/${encodeURIComponent(provider)}/${encodeURIComponent(model)}`;
};

export const conversationPath = (
	scenarioId: string,
	provider: string,
	model: string,
): string => {
	return `${evaluationPath(scenarioId, provider, model)}/conversation`;
};
