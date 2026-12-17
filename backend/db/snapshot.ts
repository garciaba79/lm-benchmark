/**
 * Snapshot fields shared by scenario, result, and evaluation writes.
 *
 * A result records the model, the inference settings that were used, and
 * either a scenario version or a copy of the questions. An evaluation
 * records the result versions it scored. Category is the parent folder.
 */

import type {
	ResultRef,
	ScenarioVersionRef,
} from "../../shared/types/common.js";
import { extractParamsNumber } from "../services/models/extractParamsNumber.js";

export type { ResultRef, ScenarioVersionRef };

export type ScenarioDefinition = {
	questions: string[];
	test: unknown;
	system_prompt: string | null;
	inference: unknown;
};

export function scenarioLabels(scenarioId: string): {
	category: string | null;
	scenario_name: string;
} {
	const parts = scenarioId.replaceAll("\\", "/").split("/").filter(Boolean);
	const scenarioName = parts[parts.length - 1] ?? scenarioId;
	const category = parts.length >= 2 ? (parts[parts.length - 2] ?? null) : null;
	return { category, scenario_name: scenarioName };
}

export function definitionFrom(source: {
	questions?: unknown;
	test?: unknown;
	system_prompt?: unknown;
	inference?: unknown;
}): ScenarioDefinition {
	return {
		questions: stringList(source.questions) ?? [],
		test: source.test ?? null,
		system_prompt:
			typeof source.system_prompt === "string" ? source.system_prompt : null,
		inference: source.inference ?? null,
	};
}

export function sameScenarioDefinition(
	left: ScenarioDefinition,
	right: ScenarioDefinition,
): boolean {
	return JSON.stringify(stable(left)) === JSON.stringify(stable(right));
}

export function scenarioVersionFrom(value: unknown): ScenarioVersionRef | null {
	if (!isRecord(value)) {
		return null;
	}
	if (typeof value.scenario !== "string" || !value.scenario) {
		return null;
	}
	if (typeof value.created !== "string" || !value.created) {
		return null;
	}
	return { scenario: value.scenario, created: value.created };
}

export function stringList(value: unknown): string[] | null {
	if (!Array.isArray(value)) {
		return null;
	}
	const texts: string[] = [];
	for (const item of value) {
		if (typeof item !== "string") {
			return null;
		}
		texts.push(item);
	}
	return texts;
}

export function inferenceUsed(
	transcript: Record<string, unknown>,
	scenario: Record<string, unknown> | null,
): Record<string, unknown> {
	const recorded = isRecord(transcript.inference) ? transcript.inference : null;
	const fallback =
		!recorded && scenario && isRecord(scenario.inference)
			? scenario.inference
			: null;
	const inference: Record<string, unknown> = {
		...(recorded ?? fallback ?? {}),
	};
	if (
		typeof transcript.context_length === "number" &&
		inference.context_length === undefined
	) {
		inference.context_length = transcript.context_length;
	}
	return inference;
}

export function modelSnapshot(
	key: string,
	transcript: Record<string, unknown>,
	row: Record<string, unknown> | null,
	inference: Record<string, unknown>,
): Record<string, unknown> {
	const source = row ?? {};
	const context = transcript.context_length;
	const displayName = source.display_name ?? transcript.display_name ?? null;
	const params = source.params ?? null;
	return {
		key,
		display_name: displayName,
		params,
		quant: source.quant ?? null,
		bits_per_weight: source.bits_per_weight ?? null,
		size_gb: source.size_gb ?? null,
		architecture: source.architecture ?? null,
		publisher: source.publisher ?? null,
		format: source.format ?? null,
		max_context_length: source.max_context_length ?? null,
		params_number: extractParamsNumber(
			typeof displayName === "string" ? displayName : null,
			typeof params === "string" ? params : null,
		),
		context_length:
			typeof context === "number" ? context : (source.context_length ?? null),
		inference,
	};
}

export function evaluatedKeys(record: Record<string, unknown>): string[] {
	if (!Array.isArray(record.evaluated_keys)) {
		return [];
	}
	const keys: string[] = [];
	for (const key of record.evaluated_keys) {
		if (typeof key === "string" && key) {
			keys.push(key);
		}
	}
	return keys;
}

/**
 * A result belongs to this scenario copy when it records that copy,
 * or when an imported result still matches it.
 */
export function resultCountsForScenario(
	result: Record<string, unknown>,
	scenario: {
		scenario: string;
		created: string;
		questions: readonly string[];
		systemPrompt: string | null;
		inference: Record<string, unknown>;
	},
): boolean {
	const version = scenarioVersionFrom(result.scenario_version);
	if (version) {
		return (
			version.scenario === scenario.scenario &&
			version.created === scenario.created
		);
	}
	return sameUnversionedResult(result, {
		inference: scenario.inference,
		questions: scenario.questions,
		systemPrompt: scenario.systemPrompt,
	});
}

export function samePlannedSnapshot(
	stored: unknown,
	planned: {
		scenarioVersion: ScenarioVersionRef | null;
		inference: Record<string, unknown>;
		questions: readonly string[];
		systemPrompt: string | null;
	},
): boolean {
	if (!isRecord(stored)) {
		return false;
	}
	const version = scenarioVersionFrom(stored.scenario_version);
	if (!version) {
		return sameUnversionedResult(stored, planned);
	}
	if (
		!planned.scenarioVersion ||
		version.scenario !== planned.scenarioVersion.scenario ||
		version.created !== planned.scenarioVersion.created
	) {
		return false;
	}
	return sameInference(stored.inference, planned.inference);
}

export function assertScenarioCapture(
	version: ScenarioVersionRef | null,
	questions: readonly string[],
): void {
	if (version || questions.length > 0) {
		return;
	}
	throw new Error(
		"Result record must reference a scenario version or include the questions.",
	);
}

function sameUnversionedResult(
	stored: Record<string, unknown>,
	planned: {
		inference: Record<string, unknown>;
		questions: readonly string[];
		systemPrompt: string | null;
	},
): boolean {
	if ("system_prompt" in stored) {
		const storedPrompt =
			typeof stored.system_prompt === "string" ? stored.system_prompt : null;
		if (storedPrompt !== planned.systemPrompt) {
			return false;
		}
	}
	const storedQuestions =
		stringList(stored.questions) ?? questionsFromMessages(stored.messages);
	if (
		storedQuestions &&
		storedQuestions.length > 0 &&
		!sameTextList(storedQuestions, planned.questions)
	) {
		return false;
	}
	if (isRecord(stored.inference)) {
		return sameInference(stored.inference, planned.inference);
	}
	return true;
}

function questionsFromMessages(value: unknown): string[] | null {
	if (!Array.isArray(value)) {
		return null;
	}
	const questions: string[] = [];
	for (const message of value) {
		if (!isRecord(message) || message.role !== "user") {
			continue;
		}
		if (typeof message.content !== "string") {
			return null;
		}
		questions.push(message.content);
	}
	return questions.length > 0 ? questions : null;
}

function sameTextList(
	left: readonly string[],
	right: readonly string[],
): boolean {
	if (left.length !== right.length) {
		return false;
	}
	return left.every((item, index) => item === right[index]);
}

function sameInference(
	stored: unknown,
	planned: Record<string, unknown>,
): boolean {
	const left = isRecord(stored) ? { ...stored } : {};
	const right = { ...planned };
	delete left.context_length;
	delete right.context_length;
	return JSON.stringify(stable(left)) === JSON.stringify(stable(right));
}

function stable(value: unknown): unknown {
	if (Array.isArray(value)) {
		return value.map((item) => stable(item));
	}
	if (!isRecord(value)) {
		return value ?? null;
	}
	const sorted: Record<string, unknown> = {};
	for (const key of Object.keys(value).sort()) {
		sorted[key] = stable(value[key]);
	}
	return sorted;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
