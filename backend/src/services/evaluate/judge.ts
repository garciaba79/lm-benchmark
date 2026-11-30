import { apiKey } from "../apiKeys.js";
import { config, type EvalBackendName } from "../config.js";
import { evalBaseUrl } from "../envValues.js";
import { messages } from "../messages.js";
import { errorText } from "../utils.js";
import { addUsage, blankUsage, usageSince } from "./scores.js";
import type { ChatMessage, UsageCounts } from "./types.js";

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

export type Judge = {
	model: string;
	generate(messages: readonly ChatMessage[]): Promise<string>;
	usage(): UsageCounts | null;
};

export type UsageLedger = {
	consume(): UsageCounts | null;
};

type Log = (line: string) => void;

type OpenAISettings = {
	model: string;
	baseUrl: string;
	apiKey: string;
	timeoutSeconds: number;
	responseFormat: unknown | null;
};

type AnthropicSettings = {
	model: string;
	apiKey: string;
	timeoutSeconds: number;
	maxTokens: number;
};

export function prepareJudge(dryRun: boolean, log: Log): Judge {
	const name = config.evalBackend;
	const spec = config.evalBackends[name];
	const model = config.evalModel.trim();
	let override = "";
	try {
		override = evalBaseUrl();
	} catch (error) {
		const message = errorText(error);
		log(messages.evaluate.backendLoadFailed(message));
		throw new Error(message);
	}
	const baseUrl = override || spec.baseUrl || "";
	const keyName = spec.keyEnv;
	const key = keyName ? apiKey(keyName) : "";
	if (keyName && !key) {
		const message = messages.env.missingApiKey(spec.label, keyName);
		if (dryRun) {
			log(messages.evaluate.keyWarning(message));
		} else {
			log(message);
			throw new Error(message);
		}
	}
	log(messages.evaluate.backend(name, spec.label));
	log(messages.evaluate.model(model));
	if (baseUrl) {
		log(messages.evaluate.baseUrl(baseUrl));
	}
	if (keyName) {
		log(messages.evaluate.apiKey(keyName, key.length > 0));
	}
	if (dryRun) {
		return dryRunJudge(model);
	}
	if (spec.kind === "grok_cli") {
		log(messages.evaluate.grokCliUnavailable);
		throw new Error(messages.evaluate.grokCliUnavailable);
	}
	if (spec.kind === "openai") {
		if (!baseUrl || !key) {
			const message = baseUrl
				? "No API key was provided for the OpenAI-compatible backend."
				: "No base URL was provided for the OpenAI-compatible backend.";
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
		return openAIJudge({
			model,
			baseUrl,
			apiKey: key,
			timeoutSeconds: config.evalTimeoutSeconds,
			responseFormat: responseFormatFor(name),
		});
	}
	if (spec.kind === "anthropic") {
		if (!key) {
			const message =
				"No Anthropic API key found. Set ANTHROPIC_API_KEY in your .env file.";
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
		if (!model) {
			const message =
				"No Anthropic model was provided. Set EVAL_MODEL in the service config.";
			log(messages.evaluate.backendLoadFailed(message));
			throw new Error(message);
		}
		return anthropicJudge({
			model,
			apiKey: key,
			timeoutSeconds: config.evalTimeoutSeconds,
			maxTokens: config.evalMaxTokens,
		});
	}
	const message = `No plugin for EVAL_BACKEND: ${name}`;
	log(message);
	throw new Error(message);
}

export function createUsageLedger(
	stored: UsageCounts | null,
	judge: Judge,
): UsageLedger {
	let usage = stored ? { ...stored } : null;
	const mark = judge.usage();
	const tracks = mark !== null;
	let cursor = mark ?? blankUsage();
	return {
		consume() {
			if (!tracks) {
				return usage ? { ...usage } : null;
			}
			const current = judge.usage() ?? blankUsage();
			const delta = usageSince(cursor, current);
			cursor = current;
			if (
				delta.requests > 0 ||
				delta.prompt_tokens > 0 ||
				delta.completion_tokens > 0 ||
				delta.total_tokens > 0
			) {
				usage = addUsage(usage ?? blankUsage(), delta);
			}
			return usage ? { ...usage } : null;
		},
	};
}

function responseFormatFor(name: EvalBackendName): unknown | null {
	if (name === "grok_api" || name === "openai") {
		return evaluationResponseFormat;
	}
	return null;
}

function dryRunJudge(model: string): Judge {
	return {
		model,
		generate() {
			return Promise.reject(new Error("Dry run does not call the backend."));
		},
		usage() {
			return null;
		},
	};
}

function openAIJudge(settings: OpenAISettings): Judge {
	const stats = blankUsage();
	const url = `${settings.baseUrl.replace(/\/+$/, "")}/chat/completions`;
	return {
		model: settings.model,
		async generate(messages) {
			const payload: Record<string, unknown> = {
				model: settings.model,
				messages,
				temperature: 0.2,
			};
			if (settings.responseFormat) {
				payload.response_format = settings.responseFormat;
			}
			const data = await postJson(
				url,
				{
					Authorization: `Bearer ${settings.apiKey}`,
					"Content-Type": "application/json",
				},
				payload,
				settings.timeoutSeconds,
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

function anthropicJudge(settings: AnthropicSettings): Judge {
	return {
		model: settings.model,
		async generate(messages) {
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
				model: settings.model,
				max_tokens: settings.maxTokens,
				messages: anthropicMessages,
			};
			if (system) {
				payload.system = system;
			}
			const data = await postJson(
				"https://api.anthropic.com/v1/messages",
				{
					"x-api-key": settings.apiKey,
					"anthropic-version": "2023-06-01",
					"Content-Type": "application/json",
				},
				payload,
				settings.timeoutSeconds,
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

async function postJson(
	url: string,
	headers: Record<string, string>,
	payload: unknown,
	timeoutSeconds: number,
	label: string,
	includeBody: boolean,
): Promise<unknown> {
	let response: Response;
	try {
		response = await fetch(url, {
			method: "POST",
			headers,
			body: JSON.stringify(payload),
			signal: AbortSignal.timeout(timeoutSeconds * 1000),
		});
	} catch (error) {
		throw new Error(
			`${label} API request failed: ${networkError(error, timeoutSeconds)}`,
		);
	}
	const text = await response.text();
	if (!response.ok) {
		const detail = includeBody && text ? `\n${text.slice(0, 1000)}` : "";
		throw new Error(
			`${label} API request failed: HTTP ${response.status} ${response.statusText} for url: ${url}${detail}`,
		);
	}
	try {
		return JSON.parse(text) as unknown;
	} catch (error) {
		throw new Error(`${label} API request failed: ${errorText(error)}`);
	}
}

function networkError(error: unknown, timeoutSeconds: number): string {
	if (isTimeout(error)) {
		return `timed out after ${timeoutSeconds} seconds`;
	}
	if (error instanceof Error && error.cause instanceof Error) {
		return error.cause.message;
	}
	return errorText(error);
}

function isTimeout(error: unknown): boolean {
	if (error instanceof Error && error.name === "TimeoutError") {
		return true;
	}
	return error instanceof Error && error.cause instanceof Error
		? error.cause.name === "TimeoutError"
		: false;
}

function tokenCount(value: unknown): number {
	if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
		return 0;
	}
	return Math.trunc(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
