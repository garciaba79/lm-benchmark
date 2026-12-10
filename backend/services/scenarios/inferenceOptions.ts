/**
 * Inference controls for the scenario edit page.
 *
 * The field list is the OpenAI-compatible set LM Studio accepts on a chat
 * request, plus context length. A running LM Studio fills defaults from the
 * loaded instance. This request does not load or unload a model.
 */

import type {
	InferenceOption,
	InferenceOptionsPayload,
} from "../../../shared/types/scenarioView.js";
import { readRuntimeSettings } from "../settings/runtime.js";
import { errorText } from "../utils.js";

const requestTimeoutMs = 4_000;

const catalog: InferenceOption[] = [
	option("temperature", "number", { step: 0.05, min: 0, max: 2 }),
	option("top_p", "number", { step: 0.05, min: 0, max: 1 }),
	option("top_k", "number", { step: 1, min: 0 }),
	option("min_p", "number", { step: 0.05, min: 0, max: 1 }),
	option("repeat_penalty", "number", { step: 0.05, min: 0 }),
	option("presence_penalty", "number", { step: 0.05 }),
	option("frequency_penalty", "number", { step: 0.05 }),
	option("max_tokens", "number", { step: 128, min: 1 }),
	option("context_length", "number", { step: 256, min: 1 }),
	option("seed", "number", { step: 1, min: 0 }),
	option("reasoning_effort", "text", {}),
];

export async function listInferenceOptions(): Promise<InferenceOptionsPayload> {
	const defaults = new Map<string, string | number>();
	let available = false;
	try {
		const settings = await readRuntimeSettings();
		const payload = await fetchModels(
			settings.lmStudio.baseUrl,
			settings.lmStudio.apiToken,
		);
		available = true;
		collectDefaults(payload, defaults);
	} catch (error) {
		console.error(errorText(error));
	}
	const options = catalog.map((item) => ({
		...item,
		defaultValue: defaults.get(item.key) ?? null,
	}));
	for (const [key, value] of defaults) {
		if (options.some((item) => item.key === key)) {
			continue;
		}
		options.push({
			key,
			control: typeof value === "number" ? "number" : "text",
			step: typeof value === "number" ? 1 : null,
			min: null,
			max: null,
			defaultValue: value,
		});
	}
	return { available, options };
}

function option(
	key: string,
	control: InferenceOption["control"],
	range: { step?: number; min?: number; max?: number },
): InferenceOption {
	return {
		key,
		control,
		step: range.step ?? null,
		min: range.min ?? null,
		max: range.max ?? null,
		defaultValue: null,
	};
}

async function fetchModels(baseUrl: string, token: string): Promise<unknown> {
	const headers: Record<string, string> = {
		Accept: "application/json",
	};
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}
	const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/v1/models`, {
		headers,
		signal: AbortSignal.timeout(requestTimeoutMs),
	});
	if (!response.ok) {
		throw new Error(`HTTP ${response.status} from LM Studio`);
	}
	return response.json() as Promise<unknown>;
}

function collectDefaults(
	payload: unknown,
	defaults: Map<string, string | number>,
): void {
	const models = modelsFrom(payload);
	for (const model of models) {
		if (!model || typeof model !== "object") {
			continue;
		}
		const record = model as Record<string, unknown>;
		if (!Array.isArray(record.loaded_instances)) {
			continue;
		}
		for (const instance of record.loaded_instances) {
			if (!instance || typeof instance !== "object") {
				continue;
			}
			readConfig((instance as Record<string, unknown>).config, defaults);
		}
	}
}

function modelsFrom(payload: unknown): unknown[] {
	if (Array.isArray(payload)) {
		return payload;
	}
	if (!payload || typeof payload !== "object") {
		return [];
	}
	const record = payload as Record<string, unknown>;
	if (Array.isArray(record.models)) {
		return record.models;
	}
	if (Array.isArray(record.data)) {
		return record.data;
	}
	return [];
}

function readConfig(
	value: unknown,
	defaults: Map<string, string | number>,
): void {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return;
	}
	for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
		if (typeof item === "number" && Number.isFinite(item)) {
			defaults.set(key, item);
			continue;
		}
		if (typeof item === "string" && item.trim()) {
			defaults.set(key, item.trim());
			continue;
		}
		if (item && typeof item === "object") {
			readConfig(item, defaults);
		}
	}
}
