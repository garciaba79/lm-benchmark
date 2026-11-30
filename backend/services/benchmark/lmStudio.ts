import { config } from "../config.js";
import { apiToken } from "../envValues.js";
import { lmStudioBaseUrl } from "../lmStudioUrl.js";
import { errorText } from "../utils.js";
import { isRecord, type LooseRecord } from "./records.js";
import type { ChatMessage } from "./types.js";

const listTimeoutMs = 30_000;
const loadTimeoutMs = 180_000;
const unloadTimeoutMs = 30_000;

const chatFields = [
	"temperature",
	"top_p",
	"top_k",
	"repeat_penalty",
	"reasoning_effort",
] as const;

export type LoadResult = {
	instanceId: string | null;
	loadedContext: unknown;
};

let baseUrl = "";

export function useStudioUrl(url: string): void {
	baseUrl = url;
}

export function studioUrl(): string {
	return baseUrl || lmStudioBaseUrl();
}

export async function fetchLoadedInstanceIds(): Promise<string[]> {
	const payload = await requestJson(
		`${studioUrl()}/api/v1/models`,
		{ method: "GET" },
		listTimeoutMs,
	);
	const models =
		isRecord(payload) && Array.isArray(payload.models) ? payload.models : [];
	const ids: string[] = [];
	for (const model of models) {
		if (!isRecord(model) || !Array.isArray(model.loaded_instances)) {
			continue;
		}
		for (const instance of model.loaded_instances) {
			if (
				!isRecord(instance) ||
				typeof instance.id !== "string" ||
				!instance.id
			) {
				continue;
			}
			ids.push(instance.id);
		}
	}
	return ids;
}

export async function loadModel(
	modelKey: string,
	inference: LooseRecord,
): Promise<LoadResult> {
	const body: LooseRecord = { model: modelKey, echo_load_config: true };
	if (inference.context_length) {
		body.context_length = inference.context_length;
	}
	const payload = await requestJson(
		`${studioUrl()}/api/v1/models/load`,
		{ method: "POST", body: JSON.stringify(body) },
		loadTimeoutMs,
	);
	const record = isRecord(payload) ? payload : {};
	const loadConfig = isRecord(record.load_config) ? record.load_config : null;
	return {
		instanceId:
			typeof record.instance_id === "string" ? record.instance_id : null,
		loadedContext: loadConfig ? loadConfig.context_length : null,
	};
}

export async function unloadInstance(instanceId: string): Promise<void> {
	await requestJson(
		`${studioUrl()}/api/v1/models/unload`,
		{ method: "POST", body: JSON.stringify({ instance_id: instanceId }) },
		unloadTimeoutMs,
	);
}

// run.py chats on the v0 route. The model list uses v1.
export async function chatCompletion(
	modelKey: string,
	messages: readonly ChatMessage[],
	inference: LooseRecord,
): Promise<unknown> {
	const body: LooseRecord = {
		model: modelKey,
		messages,
		stream: false,
		max_tokens: -1,
	};
	for (const key of chatFields) {
		if (
			key in inference &&
			inference[key] !== null &&
			inference[key] !== undefined
		) {
			body[key] = inference[key];
		}
	}
	return requestJson(
		`${studioUrl()}/api/v0/chat/completions`,
		{ method: "POST", body: JSON.stringify(body) },
		config.chatTimeoutSeconds * 1000,
	);
}

export async function helperCompletion(
	modelKey: string,
	system: string,
	user: string,
	maxTokens: number,
	timeoutMs: number,
): Promise<string | null> {
	try {
		const payload = await requestJson(
			`${studioUrl()}/api/v0/chat/completions`,
			{
				method: "POST",
				body: JSON.stringify({
					model: modelKey,
					messages: [
						{ role: "system", content: system },
						{ role: "user", content: user },
					],
					stream: false,
					max_tokens: maxTokens,
				}),
			},
			timeoutMs,
		);
		return messageText(payload);
	} catch {
		return null;
	}
}

function messageText(payload: unknown): string | null {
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

async function requestJson(
	url: string,
	init: { method: string; body?: string },
	timeoutMs: number,
): Promise<unknown> {
	let response: Response;
	try {
		response = await fetch(url, {
			method: init.method,
			headers: studioHeaders(),
			body: init.body,
			signal: AbortSignal.timeout(timeoutMs),
		});
	} catch (error) {
		throw new Error(errorText(error));
	}
	const text = await response.text();
	if (!response.ok) {
		const detail = text.trim().slice(0, 200);
		throw new Error(
			detail ? `HTTP ${response.status}: ${detail}` : `HTTP ${response.status}`,
		);
	}
	if (!text) {
		return {};
	}
	return JSON.parse(text) as unknown;
}

function studioHeaders(): Record<string, string> {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
	};
	const token = apiToken();
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}
	return headers;
}
