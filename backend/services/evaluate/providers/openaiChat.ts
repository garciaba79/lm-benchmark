/**
 * OpenAI-compatible chat used by Grok, OpenAI, and Gemini.
 * Grok and OpenAI send the score schema. Gemini does not.
 */

import type { EvaluationProviderId } from "../../../../shared/types/appSettings.js";
import { blankUsage } from "../scores.js";
import type { ChatMessage } from "../types.js";
import { isRecord, postJson, tokenCount } from "./http.js";
import type { Judge } from "./types.js";

const scoreSchema = {
	anyOf: [{ type: "integer", minimum: 0, maximum: 100 }, { type: "null" }],
};

const modelSchema = {
	type: "object",
	additionalProperties: false,
	properties: {
		key: { type: "string" },
		avg_tps: {
			anyOf: [{ type: "integer", minimum: 0 }, { type: "null" }],
		},
		correctness: scoreSchema,
		quality: scoreSchema,
		task_understanding: scoreSchema,
		instruction_following: scoreSchema,
		usefulness: scoreSchema,
		faithfulness: scoreSchema,
		pros: { type: "string" },
		cons: { type: "string" },
		notes: { type: "string" },
	},
	required: [
		"key",
		"avg_tps",
		"correctness",
		"quality",
		"task_understanding",
		"instruction_following",
		"usefulness",
		"faithfulness",
		"pros",
		"cons",
		"notes",
	],
};

const evaluationResponseFormat = {
	type: "json_schema",
	json_schema: {
		name: "evaluation_results",
		strict: true,
		schema: {
			type: "object",
			additionalProperties: false,
			properties: {
				summary: { type: "string" },
				takeaways: { type: "array", items: { type: "string" } },
				practical: { type: "array", items: { type: "string" } },
				notes: { type: "array", items: { type: "string" } },
				models: { type: "array", items: modelSchema },
			},
			required: ["summary", "takeaways", "practical", "notes", "models"],
		},
	},
};

export type OpenAIJudgeOptions = {
	provider: EvaluationProviderId;
	model: string;
	baseUrl: string;
	apiKey: string;
	timeoutSeconds: number;
	sendsSchema: boolean;
};

export function openAICompatibleJudge(options: OpenAIJudgeOptions): Judge {
	const stats = blankUsage();
	const url = `${options.baseUrl.replace(/\/+$/, "")}/chat/completions`;
	return {
		provider: options.provider,
		model: options.model,
		prepare() {
			return Promise.resolve();
		},
		release() {
			return Promise.resolve();
		},
		async generate(messages: readonly ChatMessage[]) {
			const payload: Record<string, unknown> = {
				model: options.model,
				messages,
				temperature: 0.2,
			};
			if (options.sendsSchema) {
				payload.response_format = evaluationResponseFormat;
			}
			const data = await postJson(
				url,
				{
					Authorization: `Bearer ${options.apiKey}`,
					"Content-Type": "application/json",
				},
				payload,
				options.timeoutSeconds,
				"OpenAI-compatible",
				true,
			);
			stats.requests += 1;
			const reported = isRecord(data) ? data.usage : null;
			const usage = isRecord(reported) ? reported : {};
			stats.prompt_tokens += tokenCount(usage.prompt_tokens);
			stats.completion_tokens += tokenCount(usage.completion_tokens);
			stats.total_tokens += tokenCount(usage.total_tokens);
			return openAIText(data);
		},
		usage() {
			return { ...stats };
		},
	};
}

function openAIText(data: unknown): string {
	if (!isRecord(data) || !Array.isArray(data.choices)) {
		throw new Error("Unexpected API response shape: missing choices");
	}
	const choice = data.choices[0];
	if (!isRecord(choice)) {
		throw new Error("Unexpected API response shape: missing choice");
	}
	const message = isRecord(choice.message) ? choice.message : {};
	const refusal = message.refusal;
	if (typeof refusal === "string" && refusal) {
		throw new Error(`The model refused the request: ${refusal}`);
	}
	const content =
		typeof message.content === "string" ? message.content.trim() : "";
	if (choice.finish_reason === "length") {
		throw new Error("The model reply was cut off (finish_reason=length).");
	}
	if (!content) {
		throw new Error("The model returned an empty reply.");
	}
	return content;
}
