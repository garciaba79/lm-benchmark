import { config } from "../config.js";
import { resolveSummaryModel } from "../settings/modelList.js";
import { requireSettings } from "../settings/runtime.js";
import { isRecord } from "./records.js";
import type { ScenarioRecord } from "./types.js";

const helperTimeoutMs = 60_000;
const helperMaxTokens = 600;

// The helper summary uses the v0 chat route. The model list uses v1.
export function helperSummaryUrl(): string {
	return `${requireSettings().lmStudio.baseUrl}/api/v0/chat/completions`;
}

export async function requestHelperSummary(
	records: readonly ScenarioRecord[],
): Promise<string | null> {
	const model = await resolveSummaryModel();
	if (!model) {
		return null;
	}
	try {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
		};
		const token = requireSettings().lmStudio.apiToken;
		if (token) {
			headers.Authorization = `Bearer ${token}`;
		}
		const response = await fetch(helperSummaryUrl(), {
			method: "POST",
			headers,
			body: JSON.stringify({
				model,
				messages: [
					{ role: "system", content: config.scenariosSummaryPrompt },
					{ role: "user", content: helperContext(records) },
				],
				stream: false,
				max_tokens: helperMaxTokens,
			}),
			signal: AbortSignal.timeout(helperTimeoutMs),
		});
		if (!response.ok) {
			return null;
		}
		return contentText(await response.json());
	} catch {
		return null;
	}
}

function helperContext(records: readonly ScenarioRecord[]): string {
	const lines = records.map(
		(record) => `- ${record.scenario} (${record.status})`,
	);
	return `Scenarios:\n${lines.join("\n")}`;
}

function contentText(payload: unknown): string | null {
	if (!isRecord(payload) || !Array.isArray(payload.choices)) {
		return null;
	}
	const first = payload.choices[0];
	if (!isRecord(first) || !isRecord(first.message)) {
		return null;
	}
	const content = first.message.content;
	if (typeof content !== "string") {
		return null;
	}
	const text = content.trim();
	return text ? text : null;
}
