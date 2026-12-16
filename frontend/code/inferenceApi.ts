import type {
	InferenceFieldControl,
	InferenceFieldsPayload,
	InferenceGroup,
	InferenceSource,
	InferenceValue,
} from "shared/types";

export interface InferenceOverrideRow {
	scenario: string;
	key: string;
	inference: Record<string, InferenceValue>;
	updated: string;
}

export const loadInferenceFields = async (
	model: string,
): Promise<InferenceFieldsPayload> => {
	const response = await fetch(
		`/api/inference-fields?model=${encodeURIComponent(model)}`,
	);
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok || !isFieldsPayload(body)) {
		throw new Error("inference fields request failed");
	}
	return body;
};

export const loadInferenceOverrides = async (): Promise<
	InferenceOverrideRow[]
> => {
	const response = await fetch("/api/inference-overrides");
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok || !isOverrideList(body)) {
		throw new Error("inference override request failed");
	}
	return body.overrides;
};

export const saveInferenceOverride = async (input: {
	scenario: string;
	key: string;
	values: Record<string, InferenceValue>;
	defaults: Record<string, InferenceValue>;
}): Promise<void> => {
	const response = await fetch("/api/inference-overrides", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(input),
	});
	if (!response.ok) {
		throw new Error("inference save request failed");
	}
};

export const deleteInferenceOverride = async (
	scenario: string,
	key: string,
): Promise<void> => {
	const response = await fetch("/api/inference-overrides", {
		method: "DELETE",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ scenario, key }),
	});
	if (!response.ok) {
		throw new Error("inference delete request failed");
	}
};

const groups = new Set<InferenceGroup>([
	"sampling",
	"penalties",
	"generation",
	"load",
]);

const controls = new Set<InferenceFieldControl>([
	"number",
	"integer",
	"boolean",
	"text",
	"select",
]);

const sources = new Set<InferenceSource>(["lm-studio", "default"]);

const isFieldsPayload = (body: unknown): body is InferenceFieldsPayload => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as Record<string, unknown>;
	if (
		typeof record.model !== "string" ||
		typeof record.available !== "boolean"
	) {
		return false;
	}
	if (!Array.isArray(record.fields)) {
		return false;
	}
	return record.fields.every(isField);
};

const isField = (value: unknown): boolean => {
	if (!value || typeof value !== "object") {
		return false;
	}
	const record = value as Record<string, unknown>;
	if (
		typeof record.key !== "string" ||
		!groups.has(record.group as InferenceGroup)
	) {
		return false;
	}
	if (!controls.has(record.control as InferenceFieldControl)) {
		return false;
	}
	if (record.apply !== "chat" && record.apply !== "load") {
		return false;
	}
	if (!sources.has(record.source as InferenceSource)) {
		return false;
	}
	if (!isNullableNumber(record.step) || !isNullableNumber(record.min)) {
		return false;
	}
	if (!isNullableNumber(record.max) || !isChoices(record.choices)) {
		return false;
	}
	return isNullableValue(record.baseline);
};

const isOverrideList = (
	body: unknown,
): body is { overrides: InferenceOverrideRow[] } => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const overrides = (body as Record<string, unknown>).overrides;
	if (!Array.isArray(overrides)) {
		return false;
	}
	return overrides.every(isOverrideRow);
};

const isOverrideRow = (value: unknown): value is InferenceOverrideRow => {
	if (!value || typeof value !== "object") {
		return false;
	}
	const record = value as Record<string, unknown>;
	if (typeof record.scenario !== "string" || typeof record.key !== "string") {
		return false;
	}
	if (typeof record.updated !== "string" || !isValueRecord(record.inference)) {
		return false;
	}
	return true;
};

const isValueRecord = (
	value: unknown,
): value is Record<string, InferenceValue> => {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return false;
	}
	return Object.values(value as Record<string, unknown>).every(isValue);
};

const isValue = (value: unknown): value is InferenceValue => {
	if (typeof value === "string" || typeof value === "boolean") {
		return true;
	}
	return typeof value === "number" && Number.isFinite(value);
};

const isNullableValue = (value: unknown): boolean => {
	return value === null || isValue(value);
};

const isNullableNumber = (value: unknown): boolean => {
	if (value === null) {
		return true;
	}
	return typeof value === "number" && Number.isFinite(value);
};

const isChoices = (value: unknown): boolean => {
	if (value === null) {
		return true;
	}
	return (
		Array.isArray(value) && value.every((item) => typeof item === "string")
	);
};
