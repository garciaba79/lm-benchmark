import type { InferenceField, InferenceValue } from "shared/types";

const labels: Record<string, string> = {
	context_length: "Context length",
	temperature: "Temperature",
	top_p: "Top p",
	top_k: "Top k",
	min_p: "Min p",
	repeat_penalty: "Repeat penalty",
	presence_penalty: "Presence penalty",
	frequency_penalty: "Frequency penalty",
	max_tokens: "Max tokens",
	seed: "Seed",
	stop: "Stop",
	reasoning: "Reasoning",
	eval_batch_size: "Eval batch size",
	flash_attention: "Flash attention",
	num_experts: "Experts",
	offload_kv_cache_to_gpu: "Offload KV cache to GPU",
};

export const fieldLabel = (key: string): string => {
	const known = labels[key];
	if (known) {
		return known;
	}
	const words = key.split("_").filter((part) => part.length > 0);
	const first = words[0] ?? key;
	const head = `${first.charAt(0).toUpperCase()}${first.slice(1)}`;
	return [head, ...words.slice(1)].join(" ");
};

export const formatFieldValue = (
	value: InferenceValue,
	on: string,
	off: string,
): string => {
	if (typeof value === "boolean") {
		return value ? on : off;
	}
	return String(value);
};

export const summarizeInference = (
	inference: Record<string, InferenceValue>,
	on: string,
	off: string,
): string => {
	const parts: string[] = [];
	for (const [key, value] of Object.entries(inference)) {
		parts.push(`${fieldLabel(key)} ${formatFieldValue(value, on, off)}`);
	}
	return parts.join(" · ");
};

export type FieldDraft = Record<string, InferenceValue | null>;

export const draftFrom = (
	fields: readonly InferenceField[],
	stored: Record<string, InferenceValue>,
): FieldDraft => {
	const draft: FieldDraft = {};
	for (const field of fields) {
		if (Object.hasOwn(stored, field.key)) {
			draft[field.key] = stored[field.key] ?? null;
			continue;
		}
		draft[field.key] = field.baseline;
	}
	return draft;
};

export const isOverridden = (
	field: InferenceField,
	value: InferenceValue | null,
): boolean => {
	if (value === null) {
		return false;
	}
	return !Object.is(value, field.baseline);
};

export const draftChanged = (
	fields: readonly InferenceField[],
	draft: FieldDraft,
	stored: Record<string, InferenceValue>,
): boolean => {
	for (const field of fields) {
		const value = draft[field.key] ?? null;
		const overridden = isOverridden(field, value);
		const had = Object.hasOwn(stored, field.key);
		if (!overridden && !had) {
			continue;
		}
		if (!overridden || !had || !Object.is(stored[field.key], value)) {
			return true;
		}
	}
	return false;
};

export const payloadFrom = (
	fields: readonly InferenceField[],
	draft: FieldDraft,
): {
	values: Record<string, InferenceValue>;
	defaults: Record<string, InferenceValue>;
} => {
	const values: Record<string, InferenceValue> = {};
	const defaults: Record<string, InferenceValue> = {};
	for (const field of fields) {
		const value = draft[field.key];
		if (value !== null && value !== undefined) {
			values[field.key] = value;
		}
		if (field.baseline !== null) {
			defaults[field.key] = field.baseline;
		}
	}
	return { values, defaults };
};

export const parseField = (
	field: InferenceField,
	raw: string,
): InferenceValue | null | "invalid" => {
	const trimmed = raw.trim();
	if (field.control === "text") {
		return trimmed ? trimmed : null;
	}
	if (field.control !== "number" && field.control !== "integer") {
		return "invalid";
	}
	if (!trimmed) {
		return field.baseline === null ? null : "invalid";
	}
	const value = Number(trimmed);
	if (!Number.isFinite(value)) {
		return "invalid";
	}
	if (field.control === "integer" && !Number.isInteger(value)) {
		return "invalid";
	}
	if (field.min !== null && value < field.min) {
		return "invalid";
	}
	if (field.max !== null && value > field.max) {
		return "invalid";
	}
	return value;
};
