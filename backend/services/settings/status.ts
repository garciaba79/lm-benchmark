/**
 * Safe settings snapshot for the Settings page.
 * API keys, tokens, and connection credentials are never copied into the result.
 */

import type { SettingsStatus } from "../../../shared/types/settings.js";
import { apiKey } from "../apiKeys.js";
import { config, type EvalBackendName, evalBackendNames } from "../config.js";
import { apiToken, EVAL_BASE_URL_ENV, evalBaseUrl } from "../envValues.js";
import { LM_STUDIO_BASE_URL_ENV, lmStudioBaseUrl } from "../lmStudioUrl.js";
import { isHttpUrl, stripTrailingSlashes } from "../utils.js";

// The Anthropic judge posts to this URL. It does not use evalBackends.anthropic.baseUrl.
const anthropicMessagesUrl = "https://api.anthropic.com/v1/messages";
const defaultMongoDatabase = "lm_benchmark";

export function getSettingsStatus(): SettingsStatus {
	const backendId = config.evalBackend;
	const spec = config.evalBackends[backendId];
	const override = readOverride();
	const endpoint = resolveEndpoint(backendId, override);
	const providers = evalBackendNames.map((name) => providerStatus(name));

	const status: SettingsStatus = {
		judge: {
			backendId,
			backendLabel: spec.label,
			model: config.evalModel,
			batchSize: config.evalBatchSize,
			timeoutSeconds: config.evalTimeoutSeconds,
			maxTokens: config.evalMaxTokens,
			endpoint: endpoint.endpoint,
			endpointSource: endpoint.source,
			override: override.state,
		},
		providers,
		lmStudio: readLmStudio(),
		mongodb: readMongo(),
		helperModel: config.helperModel,
	};
	return status;
}

function providerStatus(
	name: EvalBackendName,
): SettingsStatus["providers"][number] {
	const spec = config.evalBackends[name];
	const key = apiKey(spec.keyEnv);
	const endpoint =
		spec.kind === "anthropic" ? anthropicMessagesUrl : (spec.baseUrl ?? "");
	return {
		id: name,
		label: spec.label,
		keyName: spec.keyEnv,
		presence: key ? "configured" : "missing",
		active: name === config.evalBackend,
		endpoint,
	};
}

function resolveEndpoint(
	backend: EvalBackendName,
	override: OverrideRead,
): { endpoint: string; source: SettingsStatus["judge"]["endpointSource"] } {
	const spec = config.evalBackends[backend];
	if (spec.kind === "anthropic") {
		return { endpoint: anthropicMessagesUrl, source: "fixed" };
	}
	if (override.state === "set") {
		return { endpoint: override.url, source: "override" };
	}
	if (override.state === "invalid") {
		return { endpoint: "", source: "override" };
	}
	return { endpoint: spec.baseUrl ?? "", source: "default" };
}

type OverrideRead = {
	state: SettingsStatus["judge"]["override"];
	url: string;
};

function readOverride(): OverrideRead {
	const raw = process.env[EVAL_BASE_URL_ENV]?.trim() ?? "";
	if (!raw) {
		return { state: "none", url: "" };
	}
	try {
		const url = publicHttpUrl(evalBaseUrl());
		return { state: "set", url };
	} catch {
		return { state: "invalid", url: "" };
	}
}

function readLmStudio(): SettingsStatus["lmStudio"] {
	const tokenPresence = apiToken() ? "configured" : "missing";
	const raw = process.env[LM_STUDIO_BASE_URL_ENV]?.trim() ?? "";
	try {
		const url = lmStudioBaseUrl();
		return {
			url,
			source: raw ? "environment" : "default",
			presence: "configured",
			tokenPresence,
		};
	} catch {
		return {
			url: "",
			source: "environment",
			presence: "invalid",
			tokenPresence,
		};
	}
}

function readMongo(): SettingsStatus["mongodb"] {
	const uri = process.env.MONGODB_URI?.trim() ?? "";
	const named = process.env.MONGODB_DB_NAME?.trim() ?? "";
	if (!uri) {
		return { presence: "missing", host: "", database: "" };
	}
	// Same name order as backend/db/connection.ts: MONGODB_DB_NAME, URI path, then lm_benchmark.
	const parsed = parseMongoTarget(uri);
	const database = named || parsed.database || defaultMongoDatabase;
	return {
		presence: "configured",
		host: parsed.host,
		database,
	};
}

function parseMongoTarget(uri: string): { host: string; database: string } {
	try {
		const url = new URL(uri);
		const port = url.port ? `:${url.port}` : "";
		const host = url.hostname ? `${url.hostname}${port}` : "";
		const pathName = decodeURIComponent(url.pathname.replace(/^\//, ""));
		const database = pathName.split("/")[0] ?? "";
		return { host, database };
	} catch {
		return { host: "", database: "" };
	}
}

function publicHttpUrl(value: string): string {
	if (!isHttpUrl(value)) {
		throw new Error("invalid url");
	}
	const url = new URL(value);
	url.username = "";
	url.password = "";
	url.search = "";
	url.hash = "";
	return stripTrailingSlashes(url.toString());
}
