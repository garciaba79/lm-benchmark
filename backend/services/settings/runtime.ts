/**
 * Shells load settings once and keep the decrypted copy for that process.
 * The API reads the document on each request and does not use this cache.
 */

import type {
	AppSettingsDocument,
	CloudProviderId,
	EvaluationProviderId,
} from "../../../shared/types/appSettings.js";
import { cloudProviderIds } from "../../../shared/types/appSettings.js";
import { ensureSettingsDocument } from "../../db/settings/store.js";
import { providerSpec } from "../evaluate/providers/catalog.js";
import { messages } from "../messages.js";
import { decryptSecret } from "./secretBox.js";

export type RuntimeProvider = {
	apiKey: string;
	model: string;
};

export type RuntimeSettings = {
	document: AppSettingsDocument;
	providers: Record<CloudProviderId, RuntimeProvider>;
	lmStudio: {
		baseUrl: string;
		apiToken: string;
		evaluationModel: string;
		summaryModel: string;
	};
};

let active: RuntimeSettings | null = null;

export async function activateSettings(): Promise<RuntimeSettings> {
	active = await readRuntimeSettings();
	return active;
}

export function requireSettings(): RuntimeSettings {
	if (!active) {
		throw new Error("Settings were not loaded.");
	}
	return active;
}

export function rememberModel(
	provider: EvaluationProviderId,
	model: string,
): void {
	if (!active) {
		return;
	}
	if (provider === "lm_studio") {
		active.lmStudio.evaluationModel = model;
		active.document.lmStudio.evaluationModel = model;
		return;
	}
	active.providers[provider].model = model;
	active.document.providers[provider].model = model;
}

export function rememberSummaryModel(model: string): void {
	if (!active) {
		return;
	}
	active.lmStudio.summaryModel = model;
	active.document.lmStudio.summaryModel = model;
}

export async function readRuntimeSettings(): Promise<RuntimeSettings> {
	const document = await ensureSettingsDocument();
	const providers = {} as Record<CloudProviderId, RuntimeProvider>;
	for (const id of cloudProviderIds) {
		const stored = document.providers[id];
		providers[id] = {
			apiKey: (await decryptSecret(stored.apiKey)) ?? "",
			model: stored.model,
		};
	}
	return {
		document,
		providers,
		lmStudio: {
			baseUrl: document.lmStudio.baseUrl,
			apiToken: (await decryptSecret(document.lmStudio.apiToken)) ?? "",
			evaluationModel: document.lmStudio.evaluationModel,
			summaryModel: document.lmStudio.summaryModel,
		},
	};
}

export function savedModel(
	settings: RuntimeSettings,
	provider: EvaluationProviderId,
): string {
	if (provider === "lm_studio") {
		return settings.lmStudio.evaluationModel.trim();
	}
	return settings.providers[provider].model.trim();
}

export function requireProviderKey(
	settings: RuntimeSettings,
	provider: Exclude<EvaluationProviderId, "lm_studio">,
	dryRun: boolean,
): string {
	const spec = providerSpec(provider);
	const stored = settings.document.providers[provider].apiKey;
	const key = settings.providers[provider].apiKey.trim();
	if (key) {
		return key;
	}
	const message = stored
		? messages.settings.keyUnreadable(spec.label)
		: messages.settings.keyNotSet(spec.label);
	if (dryRun) {
		return "";
	}
	throw new Error(message);
}
