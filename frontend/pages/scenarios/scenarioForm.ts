import {
	normalizeCategory,
	type ScenarioDetail,
	type ScenarioDraft,
	scenarioKey,
} from "shared/types";

export const emptyDraft = (): ScenarioDraft => {
	return {
		name: "",
		description: "",
		category: "",
		systemPrompt: "",
		questions: [],
		contextSize: null,
	};
};

export const draftFromDetail = (detail: ScenarioDetail): ScenarioDraft => {
	return {
		name: detail.name,
		description: detail.description,
		category: normalizeCategory(detail.category),
		systemPrompt: detail.systemPrompt,
		questions: detail.questions.map((question) => question.text),
		contextSize: detail.contextSize,
	};
};

export const contextRawFrom = (size: number | null): string => {
	if (size == null) {
		return "";
	}
	return String(size);
};

/** Empty clears the size. A non-positive value is invalid. */
export const parseContextSize = (raw: string): number | null | undefined => {
	const trimmed = raw.trim();
	if (!trimmed) {
		return null;
	}
	const value = Number(trimmed);
	if (!Number.isFinite(value) || value <= 0) {
		return undefined;
	}
	return value;
};

export const draftSignature = (
	draft: ScenarioDraft,
	contextRaw: string,
): string => {
	return JSON.stringify({
		name: draft.name,
		description: draft.description,
		category: normalizeCategory(draft.category),
		systemPrompt: draft.systemPrompt,
		questions: draft.questions,
		contextRaw,
	});
};

export const payloadOf = (
	draft: ScenarioDraft,
	contextRaw: string,
): ScenarioDraft | null => {
	const contextSize = parseContextSize(contextRaw);
	if (contextSize === undefined) {
		return null;
	}
	if (!draft.name.trim()) {
		return null;
	}
	if (!scenarioKey(draft.category, draft.name)) {
		return null;
	}
	return {
		name: draft.name.trim(),
		description: draft.description.trim(),
		category: normalizeCategory(draft.category),
		systemPrompt: draft.systemPrompt,
		questions: draft.questions,
		contextSize,
	};
};

export const isDestructiveChange = (
	base: ScenarioDraft,
	next: ScenarioDraft,
): boolean => {
	if (base.systemPrompt.trim() !== next.systemPrompt.trim()) {
		return true;
	}
	if (base.contextSize !== next.contextSize) {
		return true;
	}
	if (base.questions.length !== next.questions.length) {
		return true;
	}
	return base.questions.some((question, index) => {
		return question.trim() !== (next.questions[index] ?? "").trim();
	});
};

export const questionPreview = (text: string): string => {
	return text.replace(/\s+/g, " ").trim();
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

export const formatContextSize = (size: number): string => {
	return new Intl.NumberFormat("en-US").format(size);
};
