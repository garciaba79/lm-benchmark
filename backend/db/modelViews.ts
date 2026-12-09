/**
 * Read model documents for the Models pages.
 * Counts come from results and scores. Speed comes from the newest root stats.
 * This read does not call LM Studio.
 */

import type { ModelDocument } from "../../shared/types/model.js";
import type {
	ModelFilter,
	ModelListPayload,
	ModelOverview,
	ModelView,
} from "../../shared/types/modelView.js";
import {
	type RootStatsDocument,
	StatsScope,
} from "../../shared/types/stats.js";
import { parseParamsToBillions } from "../services/models/catalog.js";
import { loadModelsRefresh } from "./appInfo.js";
import { getDb } from "./connection.js";
import { findNewest } from "./current.js";
import { collections } from "./setup-indexes.js";

interface CountRow {
	_id: string | null;
	count: number;
}

interface OverviewMaps {
	results: Map<string, number>;
	scores: Map<string, number>;
	speed: Map<string, number>;
}

export async function listModelViews(
	filter: ModelFilter,
): Promise<ModelListPayload> {
	const db = await getDb();
	const documents = await db
		.collection<ModelDocument>(collections.models)
		.find(filterQuery(filter))
		.toArray();
	const overview = await loadOverview(db);
	const models = sortModels(documents).map((document) =>
		toView(document, overview),
	);
	const lastModelsRefresh = await loadModelsRefresh();
	return {
		filter,
		lastModelsRefresh,
		models,
	};
}

export async function getModelView(id: string): Promise<ModelView | null> {
	const db = await getDb();
	const document = await db
		.collection<ModelDocument>(collections.models)
		.findOne({ _id: id });
	if (!document) {
		return null;
	}
	const overview = await loadOverview(db);
	return toView(document, overview);
}

function filterQuery(filter: ModelFilter): { active?: boolean } {
	if (filter === "all") {
		return {};
	}
	return { active: filter === "active" };
}

async function loadOverview(
	db: Awaited<ReturnType<typeof getDb>>,
): Promise<OverviewMaps> {
	const [resultRows, scoreRows, root] = await Promise.all([
		db
			.collection(collections.results)
			.aggregate<CountRow>([{ $group: { _id: "$key", count: { $sum: 1 } } }])
			.toArray(),
		db
			.collection(collections.scores)
			.aggregate<CountRow>([
				{ $unwind: "$models" },
				{ $group: { _id: "$models.key", count: { $sum: 1 } } },
			])
			.toArray(),
		findNewest(db.collection<RootStatsDocument>(collections.stats), {
			scope: StatsScope.Root,
		}),
	]);
	const speed = new Map<string, number>();
	const rows = root?.models ?? [];
	for (const row of rows) {
		if (typeof row.key === "string" && typeof row.avg_tps === "number") {
			speed.set(row.key, row.avg_tps);
		}
	}
	return {
		results: countMap(resultRows),
		scores: countMap(scoreRows),
		speed,
	};
}

function countMap(rows: readonly CountRow[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const row of rows) {
		if (
			typeof row._id === "string" &&
			row._id &&
			typeof row.count === "number"
		) {
			counts.set(row._id, row.count);
		}
	}
	return counts;
}

function toView(document: ModelDocument, maps: OverviewMaps): ModelView {
	const overview: ModelOverview = {
		resultCount: maps.results.get(document.key) ?? 0,
		evaluationCount: maps.scores.get(document.key) ?? 0,
		avgTps: maps.speed.has(document.key)
			? (maps.speed.get(document.key) ?? null)
			: null,
	};
	return {
		id: document._id,
		key: document.key,
		displayName: document.display_name,
		architecture: document.architecture,
		params: document.params,
		paramEstimate: document.paramEstimate,
		quant: document.quant,
		sizeGb: typeof document.size_gb === "number" ? document.size_gb : null,
		publisher: document.publisher ?? null,
		active: document.active === true,
		overview,
	};
}

function sortModels(documents: readonly ModelDocument[]): ModelDocument[] {
	const sorted = [...documents];
	sorted.sort((left, right) => {
		const bySize = sortSize(right) - sortSize(left);
		if (bySize !== 0) {
			return bySize;
		}
		const byName = sortName(left).localeCompare(sortName(right));
		if (byName !== 0) {
			return byName;
		}
		return left.key.localeCompare(right.key);
	});
	return sorted;
}

function sortSize(model: ModelDocument): number {
	const parsed = parseParamsToBillions(model.params);
	if (parsed !== null) {
		return parsed;
	}
	if (typeof model.paramEstimate === "number") {
		return model.paramEstimate;
	}
	return 0;
}

function sortName(model: ModelDocument): string {
	return (model.display_name || model.key || "").toLowerCase();
}
