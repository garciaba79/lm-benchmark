import { extractParamsNumber } from "./extractParamsNumber.js";
import type { ActiveModel, ModelSort, RawModel } from "./types.js";

export function bytesToGb(sizeBytes: number | null): number {
	if (!sizeBytes) {
		return 0;
	}
	return roundHalfEven(sizeBytes / 1024 ** 3, 2);
}

export function buildActiveModels(
	rawModels: RawModel[],
	sort: ModelSort,
): ActiveModel[] {
	const models: ActiveModel[] = rawModels.map((model) => ({
		...model,
		params_number: extractParamsNumber(model.display_name, model.params),
	}));
	sortModels(models, sort);
	return models;
}

export function modelsFromPayload(payload: unknown): RawModel[] {
	if (!payload || typeof payload !== "object") {
		throw new Error("response was not a JSON object");
	}
	const models = (payload as { models?: unknown }).models;
	const list = models === undefined ? [] : models;
	if (!Array.isArray(list)) {
		throw new Error("response models field was not a list");
	}
	const raw: RawModel[] = [];
	for (const item of list) {
		if (!item || typeof item !== "object") {
			throw new Error("response models field contained a non-object");
		}
		const record = item as Record<string, unknown>;
		if (record.type !== "llm") {
			continue;
		}
		const quant =
			record.quantization && typeof record.quantization === "object"
				? (record.quantization as Record<string, unknown>)
				: {};
		raw.push({
			key: stringOrNull(record.key),
			display_name: stringOrNull(record.display_name),
			params: stringOrNull(record.params_string),
			quant: stringOrNull(quant.name),
			bits_per_weight: numberOrNull(quant.bits_per_weight),
			size_gb: bytesToGb(numberOrNull(record.size_bytes)),
			architecture: stringOrNull(record.architecture),
			publisher: stringOrNull(record.publisher),
			format: stringOrNull(record.format),
			max_context_length: numberOrNull(record.max_context_length),
		});
	}
	return raw;
}

function sortModels(models: ActiveModel[], sort: ModelSort): void {
	models.sort((left, right) =>
		compareNumber(left.size_gb ?? 0, right.size_gb ?? 0, sort.reverseSize),
	);
	models.sort((left, right) =>
		compareText(sortName(left), sortName(right), sort.reverseName),
	);
	models.sort((left, right) =>
		compareNumber(
			left.params_number ?? 0,
			right.params_number ?? 0,
			sort.reverseParams,
		),
	);
}

function sortName(model: RawModel): string {
	return String(model.display_name || model.key || "").toLowerCase();
}

function compareNumber(left: number, right: number, reverse: boolean): number {
	if (left === right) {
		return 0;
	}
	const order = left < right ? -1 : 1;
	return reverse ? -order : order;
}

function compareText(left: string, right: string, reverse: boolean): number {
	if (left === right) {
		return 0;
	}
	const order = left < right ? -1 : 1;
	return reverse ? -order : order;
}

function roundHalfEven(value: number, digits: number): number {
	const sign = value < 0 ? -1 : 1;
	const factor = 10 ** digits;
	const scaled = Math.abs(value) * factor;
	const floor = Math.floor(scaled);
	const diff = scaled - floor;
	let rounded = floor;
	if (diff > 0.5) {
		rounded = floor + 1;
	} else if (diff === 0.5 && floor % 2 !== 0) {
		rounded = floor + 1;
	}
	return (sign * rounded) / factor;
}

function stringOrNull(value: unknown): string | null {
	if (typeof value === "string") {
		return value;
	}
	return null;
}

function numberOrNull(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}
	return null;
}
