/**
 * Picks a model from a live list. A saved id is never replaced.
 * Suggestion ids are hints. They are used only when that id is in the list.
 */

import type { ActiveModel } from "../models/types.js";

const openAISkipped = [
	"embedding",
	"whisper",
	"tts-",
	"dall-e",
	"gpt-image",
	"moderation",
	"sora",
	"realtime",
	"transcribe",
	"audio",
	"chatgpt-",
	"davinci",
	"babbage",
];

export function chooseListedModel(
	ids: readonly string[],
	suggestion: string,
	usable: (id: string) => boolean,
): string {
	if (suggestion && ids.includes(suggestion)) {
		return suggestion;
	}
	const filtered = ids.filter(usable);
	if (filtered.length > 0) {
		return filtered[0] ?? "";
	}
	return ids[0] ?? "";
}

export function suggestedId(
	ids: readonly string[],
	suggestion: string,
	usable: (id: string) => boolean,
): string {
	if (suggestion && ids.includes(suggestion)) {
		return suggestion;
	}
	const filtered = ids.filter(usable);
	return filtered[0] ?? ids[0] ?? "";
}

export function usableGrok(id: string): boolean {
	return !containsAny(id, ["image", "video", "imagine", "flux", "tts"]);
}

export function usableOpenAI(id: string): boolean {
	return !containsAny(id, openAISkipped);
}

export function usableGemini(id: string): boolean {
	return !containsAny(id, ["embedding", "imagen", "aqa", "tts"]);
}

export function usableAnthropic(_id: string): boolean {
	return true;
}

export function chooseLmStudioModel(
	models: readonly ActiveModel[],
	largest: boolean,
): ActiveModel | null {
	const usable = models.filter(
		(model): model is ActiveModel & { key: string } => !!model.key,
	);
	if (usable.length === 0) {
		return null;
	}
	usable.sort((left, right) => {
		const leftSize = left.paramEstimate ?? 0;
		const rightSize = right.paramEstimate ?? 0;
		if (leftSize !== rightSize) {
			return largest ? rightSize - leftSize : leftSize - rightSize;
		}
		return left.key.localeCompare(right.key);
	});
	return usable[0] ?? null;
}

function containsAny(id: string, parts: readonly string[]): boolean {
	const value = id.toLowerCase();
	return parts.some((part) => value.includes(part));
}
