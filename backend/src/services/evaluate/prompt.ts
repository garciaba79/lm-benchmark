import { pythonJson } from "../benchmark/jsonText.js";
import { config } from "../config.js";
import { publicResults } from "./scores.js";
import type { ResultsDocument } from "./types.js";

export function buildBatchMessage(
	instructions: string,
	document: ResultsDocument,
	batchKeys: readonly string[],
	transcripts: ReadonlyMap<string, string>,
): string {
	const parts: string[] = [];
	if (instructions) {
		parts.push(instructions.replace(/\s+$/, ""), "", "---", "");
	}
	parts.push(
		config.evalBatchPrompt.trim(),
		"",
		"Current results JSON:",
		"",
		pythonJson(publicResults(document)),
		"",
		"New transcripts:",
		"",
	);
	for (const key of batchKeys) {
		const content = transcripts.get(key) ?? "";
		parts.push(`### ${key}`, "", content.replace(/\s+$/, ""), "");
	}
	return parts.join("\n").replace(/\s+$/, "");
}

export function repairMessage(
	problem: string,
	batchKeys: readonly string[],
): string {
	const keys = batchKeys.join(", ");
	return (
		"The previous reply could not be saved. " +
		`${problem}. ` +
		`This batch must include these keys: ${keys}. ` +
		"Return the full JSON object only, with every model from the current results " +
		"and every new model. Use the same fields as the instructions."
	);
}
