import { config, type EvalBackendName } from "./config.js";
import { messages } from "./messages.js";
import { isHttpUrl, stripTrailingSlashes } from "./utils.js";

export const API_TOKEN_ENV = "API_TOKEN";
export const EVAL_BASE_URL_ENV = "EVAL_BASE_URL";

export function apiToken(): string {
	return process.env[API_TOKEN_ENV]?.trim() ?? "";
}

export function evalBaseUrl(): string {
	const value = process.env[EVAL_BASE_URL_ENV]?.trim() ?? "";
	if (!value) {
		return "";
	}
	if (!isHttpUrl(value)) {
		throw new Error(messages.env.invalidEvalBaseUrl(value));
	}
	return stripTrailingSlashes(value);
}

export function resolvedEvalBaseUrl(backend: EvalBackendName): string | null {
	const override = evalBaseUrl();
	if (override) {
		return override;
	}
	return config.evalBackends[backend].baseUrl;
}
