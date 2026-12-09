/**
 * Fetches a provider's model list. The catalog is not stored.
 * An empty saved model is filled with the chosen id.
 */

import type {
	CloudProviderId,
	EvaluationProviderId,
} from "../../../shared/types/appSettings.js";
import type { SettingsModelList } from "../../../shared/types/settings.js";
import { saveSettingsDocument } from "../../db/settings/store.js";
import {
	providerCatalog,
	providerSpec,
} from "../evaluate/providers/catalog.js";
import { messages } from "../messages.js";
import { buildActiveModels } from "../models/catalog.js";
import { fetchLmModels } from "../models/fetchModels.js";
import type { ActiveModel } from "../models/types.js";
import { errorText } from "../utils.js";
import { SettingsError } from "./document.js";
import {
	chooseListedModel,
	chooseLmStudioModel,
	suggestedId,
	usableAnthropic,
	usableGemini,
	usableGrok,
	usableOpenAI,
} from "./modelChoice.js";
import {
	readRuntimeSettings,
	rememberModel,
	rememberSummaryModel,
} from "./runtime.js";

const listTimeoutMs = 30_000;

type ModelRole = "evaluation" | "summary";

export async function listSettingsModels(
	provider: EvaluationProviderId,
	role: ModelRole,
): Promise<SettingsModelList> {
	const settings = await readRuntimeSettings();
	if (provider === "lm_studio") {
		return listLmStudio(settings, role);
	}
	return listCloud(settings, provider, role);
}

async function listCloud(
	settings: Awaited<ReturnType<typeof readRuntimeSettings>>,
	provider: CloudProviderId,
	role: ModelRole,
): Promise<SettingsModelList> {
	const spec = providerSpec(provider);
	const storedKey = settings.document.providers[provider].apiKey;
	const key = settings.providers[provider].apiKey.trim();
	if (!key) {
		throw new SettingsError(
			storedKey
				? messages.settings.keyUnreadable(spec.label)
				: messages.settings.keyNotSet(spec.label),
		);
	}
	let ids: string[];
	try {
		ids = await fetchCloudIds(provider, key);
	} catch (error) {
		throw new SettingsError(
			messages.settings.modelListFailed(spec.label, errorText(error)),
			502,
		);
	}
	const usable = usableFor(provider);
	const suggestion = spec.suggestion;
	const recommended = suggestedId(ids, suggestion, usable);
	const saved = settings.providers[provider].model.trim();
	let selected = saved;
	if (!selected) {
		selected = chooseListedModel(ids, suggestion, usable);
		if (selected) {
			settings.document.providers[provider].model = selected;
			await saveSettingsDocument(settings.document);
			rememberModel(provider, selected);
		}
	}
	return {
		provider,
		role,
		models: choiceRows(ids, selected, recommended),
		selected,
		suggested: recommended,
	};
}

async function listLmStudio(
	settings: Awaited<ReturnType<typeof readRuntimeSettings>>,
	role: ModelRole,
): Promise<SettingsModelList> {
	const spec = providerCatalog.lm_studio;
	let models: ActiveModel[];
	try {
		const url = `${settings.lmStudio.baseUrl}/api/v1/models`;
		const raw = await fetchLmModels(url, settings.lmStudio.apiToken);
		models = buildActiveModels(raw, {
			reverseParams: false,
			reverseName: false,
			reverseSize: false,
		});
	} catch (error) {
		throw new SettingsError(
			messages.settings.modelListFailed(spec.label, errorText(error)),
			502,
		);
	}
	const picked = chooseLmStudioModel(models, role === "evaluation");
	const recommended = picked?.key ?? "";
	const ids = models.flatMap((model) => (model.key ? [model.key] : []));
	const saved =
		role === "summary"
			? settings.lmStudio.summaryModel.trim()
			: settings.lmStudio.evaluationModel.trim();
	let selected = saved;
	if (!selected && recommended) {
		selected = recommended;
		if (role === "summary") {
			settings.document.lmStudio.summaryModel = selected;
			rememberSummaryModel(selected);
		} else {
			settings.document.lmStudio.evaluationModel = selected;
			rememberModel("lm_studio", selected);
		}
		await saveSettingsDocument(settings.document);
	}
	return {
		provider: "lm_studio",
		role,
		models: choiceRows(ids, selected, recommended),
		selected,
		suggested: recommended,
	};
}

export async function resolveEvaluationModel(
	provider: EvaluationProviderId,
	dryRun: boolean,
): Promise<string> {
	const settings = await readRuntimeSettings();
	const saved =
		provider === "lm_studio"
			? settings.lmStudio.evaluationModel.trim()
			: settings.providers[provider].model.trim();
	if (saved || dryRun) {
		return saved;
	}
	const listed = await listSettingsModels(provider, "evaluation");
	return listed.selected.trim();
}

export async function resolveSummaryModel(): Promise<string> {
	const settings = await readRuntimeSettings();
	if (settings.lmStudio.summaryModel.trim()) {
		return settings.lmStudio.summaryModel.trim();
	}
	try {
		const listed = await listSettingsModels("lm_studio", "summary");
		return listed.selected.trim();
	} catch {
		return "";
	}
}

async function fetchCloudIds(
	provider: CloudProviderId,
	apiKey: string,
): Promise<string[]> {
	if (provider === "anthropic") {
		return fetchAnthropicIds(apiKey);
	}
	const base = providerCatalog[provider].baseUrl ?? "";
	const payload = await getJson(`${base}/models`, {
		Authorization: `Bearer ${apiKey}`,
	});
	return openAIIds(payload);
}

async function fetchAnthropicIds(apiKey: string): Promise<string[]> {
	const headers = {
		"x-api-key": apiKey,
		"anthropic-version": "2023-06-01",
	};
	const ids: string[] = [];
	let after = "";
	for (let page = 0; page < 20; page += 1) {
		const url = new URL("https://api.anthropic.com/v1/models");
		url.searchParams.set("limit", "1000");
		if (after) {
			url.searchParams.set("after_id", after);
		}
		const payload = await getJson(url.toString(), headers);
		ids.push(...anthropicIds(payload));
		if (!isRecord(payload) || payload.has_more !== true) {
			break;
		}
		const last = typeof payload.last_id === "string" ? payload.last_id : "";
		if (!last || last === after) {
			break;
		}
		after = last;
	}
	return ids;
}

async function getJson(
	url: string,
	headers: Record<string, string>,
): Promise<unknown> {
	let response: Response;
	try {
		response = await fetch(url, {
			method: "GET",
			headers,
			signal: AbortSignal.timeout(listTimeoutMs),
		});
	} catch (error) {
		throw new Error(errorText(error));
	}
	if (!response.ok) {
		throw new Error(`HTTP ${response.status} for ${url}`);
	}
	return response.json() as Promise<unknown>;
}

function openAIIds(payload: unknown): string[] {
	if (!isRecord(payload) || !Array.isArray(payload.data)) {
		throw new Error("The model list was not recognized.");
	}
	const ids: string[] = [];
	for (const item of payload.data) {
		if (isRecord(item) && typeof item.id === "string" && item.id.trim()) {
			ids.push(item.id.trim());
		}
	}
	return ids;
}

function anthropicIds(payload: unknown): string[] {
	if (!isRecord(payload) || !Array.isArray(payload.data)) {
		throw new Error("The model list was not recognized.");
	}
	const ids: string[] = [];
	for (const item of payload.data) {
		if (isRecord(item) && typeof item.id === "string" && item.id.trim()) {
			ids.push(item.id.trim());
		}
	}
	return ids;
}

function choiceRows(
	ids: readonly string[],
	selected: string,
	recommended: string,
): SettingsModelList["models"] {
	const rows = new Map<string, { id: string; suggested: boolean }>();
	if (selected) {
		rows.set(selected, { id: selected, suggested: selected === recommended });
	}
	for (const id of ids) {
		rows.set(id, { id, suggested: id === recommended });
	}
	return [...rows.values()];
}

function usableFor(provider: CloudProviderId): (id: string) => boolean {
	if (provider === "grok_api") {
		return usableGrok;
	}
	if (provider === "openai") {
		return usableOpenAI;
	}
	if (provider === "gemini") {
		return usableGemini;
	}
	return usableAnthropic;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
