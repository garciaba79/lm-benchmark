/**
 * Anthropic messages API. max_tokens is required. Token usage is not recorded.
 */

import type { ChatMessage } from "../types.js";
import { anthropicMessagesUrl } from "./catalog.js";
import { isRecord, postJson } from "./http.js";
import type { Judge } from "./types.js";

export type AnthropicJudgeOptions = {
	model: string;
	apiKey: string;
	timeoutSeconds: number;
	maxTokens: number;
};

export function anthropicJudge(options: AnthropicJudgeOptions): Judge {
	return {
		provider: "anthropic",
		model: options.model,
		prepare() {
			return Promise.resolve();
		},
		release() {
			return Promise.resolve();
		},
		async generate(messages: readonly ChatMessage[]) {
			let system = "";
			const anthropicMessages: { role: string; content: string }[] = [];
			for (const message of messages) {
				if (message.role === "system") {
					system = message.content;
					continue;
				}
				if (message.role === "user" || message.role === "assistant") {
					anthropicMessages.push({
						role: message.role,
						content: message.content,
					});
				}
			}
			const payload: Record<string, unknown> = {
				model: options.model,
				max_tokens: options.maxTokens,
				messages: anthropicMessages,
			};
			if (system) {
				payload.system = system;
			}
			const data = await postJson(
				anthropicMessagesUrl,
				{
					"x-api-key": options.apiKey,
					"anthropic-version": "2023-06-01",
					"Content-Type": "application/json",
				},
				payload,
				options.timeoutSeconds,
				"Anthropic",
				false,
			);
			return anthropicText(data);
		},
		usage() {
			return null;
		},
	};
}

function anthropicText(data: unknown): string {
	if (
		!isRecord(data) ||
		!Array.isArray(data.content) ||
		!isRecord(data.content[0])
	) {
		throw new Error("Unexpected Anthropic response shape: missing text");
	}
	const text = data.content[0].text;
	if (typeof text !== "string") {
		throw new Error("Unexpected Anthropic response shape: missing text");
	}
	return text.trim();
}
