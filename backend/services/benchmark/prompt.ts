import { contextLengthFrom } from "./format.js";
import { isRecord, type LooseRecord } from "./records.js";

export function inferenceForRun(
	useCustomInfer: boolean,
	loaded: unknown,
): LooseRecord {
	if (!useCustomInfer || !isRecord(loaded)) {
		return {};
	}
	return loaded;
}

export function requestedContext(inference: LooseRecord): number | null {
	return contextLengthFrom(inference.context_length);
}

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
