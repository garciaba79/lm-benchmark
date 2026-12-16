/**
 * Inference fields for one model.
 *
 * GET /api/v0/models/{id} reports max context and, when the model is loaded,
 * the context length allocated in memory. It does not report sampler values.
 * Those stay empty so the form can say the LM Studio value is the default.
 * This request does not load or unload a model.
 */

import type {
	InferenceApply,
	InferenceField,
	InferenceFieldControl,
	InferenceFieldsPayload,
	InferenceGroup,
} from "../../../shared/types/inferenceFields.js";
import type { InferenceValue } from "../../../shared/types/inferenceOverride.js";
import { readRuntimeSettings } from "../settings/runtime.js";
import { errorText } from "../utils.js";

const requestTimeoutMs = 4_000;

export async function modelFields(
	modelKey: string,
): Promise<InferenceFieldsPayload> {
	const fields = catalog();
	const settings = await readRuntimeSettings();
	try {
		const model = await fetchModel(
			settings.lmStudio.baseUrl,
			settings.lmStudio.apiToken,
			modelKey,
		);
		if (model) {
			applyContext(fields, model);
		}
		return { model: modelKey, available: true, fields };
	} catch (error) {
		console.error(errorText(error));
		return { model: modelKey, available: false, fields };
	}
}

function catalog(): InferenceField[] {
	return [
		openNumber("temperature", "sampling", "chat", 0.01, { min: 0, max: 2 }),
		openNumber("top_p", "sampling", "chat", 0.01, { min: 0, max: 1 }),
		openNumber("min_p", "sampling", "chat", 0.01, { min: 0, max: 1 }),
		openInteger("context_length", "load", "load", { min: 1 }),
	];
}

function applyContext(fields: InferenceField[], model: StudioModel): void {
	const context = fields.find((field) => field.key === "context_length");
	if (!context) {
		return;
	}
	const maximum = positiveNumber(model.max_context_length);
	if (maximum !== null) {
		context.max = maximum;
	}
	if (model.state !== "loaded") {
		return;
	}
	const loaded = positiveNumber(model.loaded_context_length);
	if (loaded === null) {
		return;
	}
	context.baseline = loaded;
	context.source = "lm-studio";
	if (context.max !== null && loaded > context.max) {
		context.max = loaded;
	}
}

function openNumber(
	key: string,
	group: InferenceGroup,
	apply: InferenceApply,
	step: number,
	range: { min?: number; max?: number },
): InferenceField {
	return field(key, group, "number", apply, null, step, range);
}

function openInteger(
	key: string,
	group: InferenceGroup,
	apply: InferenceApply,
	range: { min?: number; max?: number },
): InferenceField {
	return field(key, group, "integer", apply, null, 1, range);
}

function field(
	key: string,
	group: InferenceGroup,
	control: InferenceFieldControl,
	apply: InferenceApply,
	baseline: InferenceValue | null,
	step: number | null,
	range: { min?: number; max?: number },
): InferenceField {
	return {
		key,
		group,
		control,
		apply,
		step,
		min: range.min ?? null,
		max: range.max ?? null,
		choices: null,
		baseline,
		source: "default",
	};
}

interface StudioModel {
	id?: unknown;
	state?: unknown;
	max_context_length?: unknown;
	loaded_context_length?: unknown;
}

async function fetchModel(
	baseUrl: string,
	token: string,
	modelKey: string,
): Promise<StudioModel | null> {
	const headers: Record<string, string> = {
		Accept: "application/json",
	};
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}
	const id = encodeURIComponent(modelKey);
	const response = await fetch(
		`${baseUrl.replace(/\/$/, "")}/api/v0/models/${id}`,
		{
			headers,
			signal: AbortSignal.timeout(requestTimeoutMs),
		},
	);
	if (response.status === 404) {
		return null;
	}
	if (!response.ok) {
		throw new Error(`HTTP ${response.status} from LM Studio`);
	}
	const payload: unknown = await response.json();
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
		return null;
	}
	return payload as StudioModel;
}

function positiveNumber(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value) && value > 0) {
		return value;
	}
	return null;
}
