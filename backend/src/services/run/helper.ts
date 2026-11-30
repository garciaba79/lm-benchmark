import { config } from "../config.js";
import { pythonFixed0 } from "./format.js";
import { helperCompletion } from "./lmStudio.js";
import { isRecord } from "./records.js";

const helperTimeoutMs = 60_000;
const helperMaxTokens = 150;

export function speedBrief(models: unknown): string | null {
	if (!Array.isArray(models)) {
		return null;
	}
	const lines: string[] = [];
	for (const model of models) {
		if (!isRecord(model) || "error" in model || typeof model.key !== "string") {
			continue;
		}
		if (!model.key) {
			continue;
		}
		const name =
			typeof model.display_name === "string" && model.display_name
				? model.display_name
				: model.key;
		const average = typeof model.avg_tps === "number" ? model.avg_tps : 0;
		lines.push(`${name}: ${pythonFixed0(average)} t/s`);
	}
	if (lines.length === 0) {
		return null;
	}
	return lines.join("\n");
}

export async function requestRunSummary(brief: string): Promise<string | null> {
	if (!config.helperModel) {
		return null;
	}
	return helperCompletion(
		config.helperModel,
		config.runSummaryPrompt,
		brief,
		helperMaxTokens,
		helperTimeoutMs,
	);
}
