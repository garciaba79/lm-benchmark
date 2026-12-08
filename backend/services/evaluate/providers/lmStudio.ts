/**
 * LM Studio evaluation uses the native v1 API.
 * It unloads every loaded instance, loads the chosen model, chats, then unloads again.
 */

import {
	fetchLoadedInstanceIds,
	loadModel,
	unloadInstance,
} from "../../benchmark/lmStudio.js";
import { requireSettings } from "../../settings/runtime.js";
import { errorText } from "../../utils.js";
import { blankUsage } from "../scores.js";
import type { ChatMessage } from "../types.js";
import { isRecord, postJson, tokenCount } from "./http.js";
import type { Judge } from "./types.js";

export type LmStudioJudgeOptions = {
	model: string;
	baseUrl: string;
	apiToken: string;
	timeoutSeconds: number;
	contextLength: number;
};

export function lmStudioJudge(options: LmStudioJudgeOptions): Judge {
	const stats = blankUsage();
	return {
		provider: "lm_studio",
		model: options.model,
		async prepare() {
			await unloadAll();
			await loadModel(options.model, {
				context_length: options.contextLength,
			});
		},
		async release() {
			await unloadAll();
		},
		async generate(messages: readonly ChatMessage[]) {
			const url = `${options.baseUrl.replace(/\/+$/, "")}/api/v1/chat`;
			const headers: Record<string, string> = {
				"Content-Type": "application/json",
			};
			if (options.apiToken) {
				headers.Authorization = `Bearer ${options.apiToken}`;
			}
			const data = await postJson(
				url,
				headers,
				chatBody(options.model, messages),
				options.timeoutSeconds,
				"LM Studio",
				true,
			);
			stats.requests += 1;
			const reported = isRecord(data) ? data.stats : null;
			const usage = isRecord(reported) ? reported : {};
			const prompt = tokenCount(usage.input_tokens);
			const completion = tokenCount(usage.total_output_tokens);
			stats.prompt_tokens += prompt;
			stats.completion_tokens += completion;
			stats.total_tokens += prompt + completion;
			return lmStudioText(data);
		},
		usage() {
			return { ...stats };
		},
	};
}

export async function lmStudioContextLength(modelKey: string): Promise<number> {
	const payload = await listPayload();
	const models =
		isRecord(payload) && Array.isArray(payload.models) ? payload.models : [];
	for (const model of models) {
		if (!isRecord(model) || model.key !== modelKey) {
			continue;
		}
		const length = model.max_context_length;
		if (typeof length === "number" && Number.isFinite(length) && length > 0) {
			return Math.trunc(length);
		}
	}
	return 0;
}

async function listPayload(): Promise<unknown> {
	const settings = requireSettings();
	const headers: Record<string, string> = {};
	if (settings.lmStudio.apiToken) {
		headers.Authorization = `Bearer ${settings.lmStudio.apiToken}`;
	}
	const response = await fetch(`${settings.lmStudio.baseUrl}/api/v1/models`, {
		headers,
		signal: AbortSignal.timeout(30_000),
	});
	if (!response.ok) {
		throw new Error(`HTTP ${response.status}`);
	}
	return response.json() as Promise<unknown>;
}

function chatBody(model: string, messages: readonly ChatMessage[]) {
	const system = messages
		.filter((message) => message.role === "system")
		.map((message) => message.content)
		.join("\n\n");
	const turns = messages.filter((message) => message.role !== "system");
	const input = turns
		.map((message) => {
			const label = message.role === "assistant" ? "Assistant" : "User";
			return `${label}:\n${message.content}`;
		})
		.join("\n\n");
	const body: Record<string, unknown> = {
		model,
		input,
		temperature: 0.2,
		store: false,
	};
	if (system) {
		body.system_prompt = system;
	}
	return body;
}

function lmStudioText(data: unknown): string {
	if (!isRecord(data) || !Array.isArray(data.output)) {
		throw new Error("Unexpected LM Studio response shape: missing output");
	}
	const parts: string[] = [];
	for (const item of data.output) {
		if (!isRecord(item) || item.type !== "message") {
			continue;
		}
		if (typeof item.content === "string" && item.content.trim()) {
			parts.push(item.content.trim());
		}
	}
	const text = parts.join("\n").trim();
	if (!text) {
		throw new Error("The model returned an empty reply.");
	}
	return text;
}

async function unloadAll(): Promise<void> {
	let ids: string[] = [];
	try {
		ids = await fetchLoadedInstanceIds();
	} catch (error) {
		throw new Error(`Could not list loaded models: ${errorText(error)}`);
	}
	for (const id of ids) {
		try {
			await unloadInstance(id);
		} catch (error) {
			throw new Error(`Could not unload ${id}: ${errorText(error)}`);
		}
	}
}
