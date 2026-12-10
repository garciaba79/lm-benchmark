import type {
	InferenceOption,
	ScenarioDetail,
	ScenarioDraft,
} from "shared/types";

export const draftFromDetail = (detail: ScenarioDetail): ScenarioDraft => {
	const values = detail.inferenceValues;
	return {
		name: detail.name,
		description: detail.description,
		systemPrompt: detail.systemPrompt,
		questions: detail.questions.map((question) => question.text),
		inference: Object.keys(values).length > 0 ? { ...values } : null,
	};
};

export const serializeDraft = (draft: ScenarioDraft): string => {
	return JSON.stringify({
		name: draft.name.trim(),
		description: draft.description.trim(),
		systemPrompt: draft.systemPrompt,
		questions: draft.questions,
		inference: sortedInference(draft.inference),
	});
};

export const payloadOf = (draft: ScenarioDraft): ScenarioDraft => {
	const parsed = JSON.parse(serializeDraft(draft)) as ScenarioDraft;
	return parsed;
};

export const fieldLabel = (key: string): string => {
	return key
		.split("_")
		.map((part, index) => {
			if (part.length <= 1) {
				return part.toUpperCase();
			}
			if (index === 0) {
				return `${part.charAt(0).toUpperCase()}${part.slice(1)}`;
			}
			return part;
		})
		.join(" ");
};

export const formatInference = (
	values: Record<string, string | number>,
): string => {
	return Object.entries(values)
		.map(([key, value]) => `${key}: ${value}`)
		.join(", ");
};

export const questionPreview = (text: string): string => {
	return text.replace(/\s+/g, " ").trim();
};

export const fieldsFor = (
	options: readonly InferenceOption[],
	inference: Record<string, string | number> | null,
): InferenceOption[] => {
	const known = new Set(options.map((option) => option.key));
	const extras: InferenceOption[] = [];
	for (const [key, value] of Object.entries(inference ?? {})) {
		if (known.has(key)) {
			continue;
		}
		extras.push({
			key,
			control: typeof value === "number" ? "number" : "text",
			step: typeof value === "number" ? 1 : null,
			min: null,
			max: null,
			defaultValue: null,
		});
	}
	return [...options, ...extras];
};

export const overridesDiffer = (
	inference: Record<string, string | number> | null,
	options: readonly InferenceOption[],
): boolean => {
	if (!inference) {
		return false;
	}
	return Object.entries(inference).some(([key, value]) => {
		const option = options.find((item) => item.key === key);
		if (!option || option.defaultValue === null) {
			return true;
		}
		return option.defaultValue !== value;
	});
};

export const valueMatchesDefault = (
	option: InferenceOption,
	raw: string,
): boolean => {
	if (option.defaultValue === null) {
		return false;
	}
	if (option.control === "number") {
		const parsed = Number(raw);
		return Number.isFinite(parsed) && parsed === option.defaultValue;
	}
	return raw === String(option.defaultValue);
};

export const commitInference = (
	current: Record<string, string | number> | null,
	option: InferenceOption,
	raw: string,
): Record<string, string | number> | null => {
	const next = { ...(current ?? {}) };
	const trimmed = raw.trim();
	if (!trimmed) {
		delete next[option.key];
		return emptyInference(next);
	}
	if (option.control === "number") {
		const parsed = Number(trimmed);
		if (!Number.isFinite(parsed)) {
			return current;
		}
		if (option.defaultValue === parsed) {
			delete next[option.key];
		} else {
			next[option.key] = parsed;
		}
		return emptyInference(next);
	}
	if (option.defaultValue === trimmed) {
		delete next[option.key];
	} else {
		next[option.key] = trimmed;
	}
	return emptyInference(next);
};

export const moveItem = (
	items: readonly string[],
	from: number,
	to: number,
): string[] => {
	if (
		from === to ||
		from < 0 ||
		to < 0 ||
		from >= items.length ||
		to >= items.length
	) {
		return [...items];
	}
	const next = [...items];
	const [item] = next.splice(from, 1);
	if (item === undefined) {
		return [...items];
	}
	next.splice(to, 0, item);
	return next;
};

export const selectedAfterMove = (
	selected: number,
	from: number,
	to: number,
): number => {
	if (selected === from) {
		return to;
	}
	if (from < selected && to >= selected) {
		return selected - 1;
	}
	if (from > selected && to <= selected) {
		return selected + 1;
	}
	return selected;
};

export const selectedAfterRemove = (
	selected: number,
	index: number,
	length: number,
): number => {
	if (length <= 0) {
		return -1;
	}
	if (selected > index) {
		return selected - 1;
	}
	if (selected === index) {
		return Math.min(index, length - 1);
	}
	return selected;
};

const sortedInference = (
	inference: ScenarioDraft["inference"],
): ScenarioDraft["inference"] => {
	if (!inference) {
		return null;
	}
	const sorted: Record<string, string | number> = {};
	for (const key of Object.keys(inference).sort()) {
		const value = inference[key];
		if (value !== undefined) {
			sorted[key] = value;
		}
	}
	return Object.keys(sorted).length > 0 ? sorted : null;
};

const emptyInference = (
	values: Record<string, string | number>,
): Record<string, string | number> | null => {
	return Object.keys(values).length > 0 ? values : null;
};
