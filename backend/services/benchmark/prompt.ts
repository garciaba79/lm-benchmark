import type { LooseRecord } from "./records.js";

export function resolveSystemPrompt(
	testInfo: LooseRecord,
	inference: LooseRecord,
	systemText: string | null,
): string | null {
	if (testInfo.system_prompt === false) {
		return null;
	}
	const inline = textValue(testInfo.system);
	if (inline) {
		return inline;
	}
	const fromInference = textValue(inference.system);
	if (fromInference) {
		return fromInference;
	}
	const fromFile = textValue(systemText);
	return fromFile;
}

function textValue(value: unknown): string | null {
	if (typeof value !== "string") {
		return null;
	}
	const text = value.trim();
	return text ? text : null;
}
