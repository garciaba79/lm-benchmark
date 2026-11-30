import { messages } from "./messages.js";
import { isHttpUrl, stripTrailingSlashes } from "./utils.js";

export const LM_STUDIO_BASE_URL_ENV = "LM_STUDIO_BASE_URL";

const defaultLmStudioBaseUrl = "http://localhost:1234";

export function lmStudioBaseUrl(): string {
	const value = process.env[LM_STUDIO_BASE_URL_ENV]?.trim() ?? "";
	if (!value) {
		return defaultLmStudioBaseUrl;
	}
	if (!isHttpUrl(value)) {
		throw new Error(messages.env.invalidLmStudioUrl(value));
	}
	return stripTrailingSlashes(value);
}
