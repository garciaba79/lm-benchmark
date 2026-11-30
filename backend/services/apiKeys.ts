import { messages } from "./messages.js";

export const apiKeyNames = [
	"GROK_API_KEY",
	"OPENAI_API_KEY",
	"GEMINI_API_KEY",
	"ANTHROPIC_API_KEY",
] as const;

export type ApiKeyName = (typeof apiKeyNames)[number];

export function apiKey(name: ApiKeyName): string {
	return process.env[name]?.trim() ?? "";
}

export function requireApiKey(name: ApiKeyName, label: string): string {
	const value = apiKey(name);
	if (!value) {
		throw new Error(messages.env.missingApiKey(label, name));
	}
	return value;
}
