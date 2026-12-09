import type { ActiveModel, ModelSort, RawModel } from "./types.js";

type EnhancedModel = ActiveModel & {
	param_resolved: number;
	is_known: boolean;
};

type KnownModel = {
	size_gb: number;
	param_resolved: number;
};

export function bytesToGb(sizeBytes: number | null): number {
	if (!sizeBytes) {
		return 0;
	}
	return roundHalfEven(sizeBytes / 1024 ** 3, 2);
}

export function parseParamsToBillions(params: string | null): number | null {
	if (!params) {
		return null;
	}
	const text = params.trim().toLowerCase();
	if (text.includes("x")) {
		return null;
	}
	const match = text.match(/^([\d.]+)\s*(b|m)?$/);
	if (!match) {
		return null;
	}
	const value = Number(match[1]);
	if (!Number.isFinite(value)) {
		return null;
	}
	if (match[2] === "m") {
		return value / 1000;
	}
	return value;
}

export function modelNameParam(name: string | null): number | null {
	if (!name) {
		return null;
	}
	const cleaned = name.toLowerCase();
	const sized = lastMatch(
		cleaned,
		/(?:^|[-_./])(\d+(?:\.\d+)?)([bm])(?:$|[-_./])/g,
	);
	if (sized) {
		const value = Number(sized[1]);
		if (!Number.isFinite(value)) {
			return null;
		}
		return sized[2] === "m" ? value / 1000 : value;
	}
	const effective = lastMatch(
		cleaned,
		/(?:^|[-_./])e(\d+(?:\.\d+)?)b(?:$|[-_./])/g,
	);
	if (effective) {
		const value = Number(effective[1]);
		return Number.isFinite(value) ? value : null;
	}
	const word = lastMatch(cleaned, /\b(\d+(?:\.\d+)?)(b)\b/g);
	if (word) {
		const value = Number(word[1]);
		return Number.isFinite(value) ? value : null;
	}
	return null;
}

export function buildActiveModels(
	rawModels: RawModel[],
	sort: ModelSort,
): ActiveModel[] {
	const processed: EnhancedModel[] = [];
	const knownPool: KnownModel[] = [];
	for (const model of rawModels) {
		const parsed = parseParamsToBillions(model.params);
		const known = parsed !== null;
		const item: EnhancedModel = {
			...model,
			paramEstimate: null,
			param_resolved: known ? parsed : 0,
			is_known: known,
		};
		processed.push(item);
		if (known) {
			knownPool.push(item);
		}
	}
	for (const item of processed) {
		if (item.is_known) {
			continue;
		}
		const named = modelNameParam(item.key) ?? modelNameParam(item.display_name);
		if (named !== null) {
			item.paramEstimate = named;
			item.param_resolved = named;
		} else {
			item.paramEstimate = estimateParamFromPeers(item, knownPool);
			item.param_resolved = item.paramEstimate;
		}
	}
	sortModels(processed, sort);
	return processed.map((model) => ({
		key: model.key,
		display_name: model.display_name,
		params: model.params,
		quant: model.quant,
		bits_per_weight: model.bits_per_weight,
		size_gb: model.size_gb,
		architecture: model.architecture,
		publisher: model.publisher,
		format: model.format,
		max_context_length: model.max_context_length,
		paramEstimate: model.paramEstimate,
	}));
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

function estimateParamFromPeers(
	unknown: { size_gb: number },
	known: KnownModel[],
): number {
	if (known.length === 0) {
		return 1;
	}
	let closest = known[0];
	let best = Math.abs(closest.size_gb - unknown.size_gb);
	for (const item of known.slice(1)) {
		const distance = Math.abs(item.size_gb - unknown.size_gb);
		if (distance < best) {
			best = distance;
			closest = item;
		}
	}
	return closest.param_resolved;
}

function sortModels(models: EnhancedModel[], sort: ModelSort): void {
	models.sort((left, right) =>
		compareNumber(left.size_gb ?? 0, right.size_gb ?? 0, sort.reverseSize),
	);
	models.sort((left, right) =>
		compareText(sortName(left), sortName(right), sort.reverseName),
	);
	models.sort((left, right) =>
		compareNumber(
			left.param_resolved,
			right.param_resolved,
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

function lastMatch(value: string, pattern: RegExp): RegExpExecArray | null {
	const flags = pattern.flags.includes("g")
		? pattern.flags
		: `${pattern.flags}g`;
	const expression = new RegExp(pattern.source, flags);
	let found: RegExpExecArray | null = null;
	let match = expression.exec(value);
	while (match) {
		found = match;
		match = expression.exec(value);
	}
	return found;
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
