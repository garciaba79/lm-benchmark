/**
 * Safe settings snapshot for the Settings page.
 * API keys, tokens, and connection credentials are never copied into the result.
 */

import type { SettingsStatus } from "../../../shared/types/settings.js";
import { countMarkedDocuments } from "../../db/scenarioDeletion.js";
import { ensureSettingsDocument } from "../../db/settings/store.js";
import {
	providerEndpoint,
	providerList,
} from "../evaluate/providers/catalog.js";
import { isHttpUrl, stripTrailingSlashes } from "../utils.js";

const defaultMongoDatabase = "lm_benchmark";

export async function getSettingsStatus(): Promise<SettingsStatus> {
	const document = await ensureSettingsDocument();
	const lmStudio = readLmStudio(document.lmStudio.baseUrl);
	const active = document.evaluation.provider;
	const providers = providerList.map((spec) => {
		const model =
			spec.id === "lm_studio"
				? document.lmStudio.evaluationModel
				: document.providers[spec.id].model;
		const presence =
			spec.id === "lm_studio"
				? lmStudio.presence === "configured"
					? ("configured" as const)
					: ("missing" as const)
				: document.providers[spec.id].apiKey
					? ("configured" as const)
					: ("missing" as const);
		return {
			id: spec.id,
			label: spec.label,
			presence,
			active: spec.id === active,
			endpoint: providerEndpoint(
				spec.id,
				lmStudio.url || document.lmStudio.baseUrl,
			),
			model,
		};
	});
	const activeSpec = providerList.find((spec) => spec.id === active);
	const activeModel =
		active === "lm_studio"
			? document.lmStudio.evaluationModel
			: document.providers[active].model;
	return {
		appearance: { colorMode: document.appearance.colorMode },
		language: "en",
		evaluation: {
			providerId: active,
			providerLabel: activeSpec?.label ?? active,
			model: activeModel,
			batchSize: document.evaluation.batchSize,
			timeoutSeconds: document.evaluation.timeoutSeconds,
			maxTokens: document.evaluation.maxTokens,
			endpoint: providerEndpoint(
				active,
				lmStudio.url || document.lmStudio.baseUrl,
			),
		},
		providers,
		lmStudio: {
			url: lmStudio.url,
			presence: lmStudio.presence,
			tokenPresence: document.lmStudio.apiToken ? "configured" : "missing",
			evaluationModel: document.lmStudio.evaluationModel,
			summaryModel: document.lmStudio.summaryModel,
		},
		benchmark: { ...document.benchmark },
		deletion: {
			retentionDays: document.deletion.retentionDays,
			markedCount: await countMarkedDocuments(),
		},
		mongodb: readMongo(),
		console: {
			...document.console,
			sources: { ...document.console.sources },
		},
	};
}

function readLmStudio(stored: string): {
	url: string;
	presence: SettingsStatus["lmStudio"]["presence"];
} {
	const trimmed = stored.trim();
	if (!trimmed || !isHttpUrl(trimmed)) {
		return { url: trimmed, presence: "invalid" };
	}
	return { url: publicHttpUrl(trimmed), presence: "configured" };
}

function readMongo(): SettingsStatus["mongodb"] {
	const uri = process.env.MONGODB_URI?.trim() ?? "";
	const named = process.env.MONGODB_DB_NAME?.trim() ?? "";
	if (!uri) {
		return { presence: "missing", host: "", database: "" };
	}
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
	const url = new URL(value);
	url.username = "";
	url.password = "";
	url.search = "";
	url.hash = "";
	return stripTrailingSlashes(url.toString());
}
