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
import { extractParamsNumber } from "../services/models/extractParamsNumber.js";
import { loadModelsRefresh } from "./appInfo.js";
import { getDb } from "./connection.js";
import { findNewest, pickNewestBy } from "./current.js";
import { liveFilter, markedScenarioIds } from "./scenarioDeletion.js";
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
	const [resultRows, scoreRows, root, marked] = await Promise.all([
		db
			.collection(collections.results)
			.aggregate<CountRow>([
				{ $match: liveFilter({}) },
				{ $group: { _id: "$key", count: { $sum: 1 } } },
			])
			.toArray(),
		db
			.collection(collections.scores)
			.aggregate<CountRow>([
				{ $match: liveFilter({}) },
				{ $unwind: "$models" },
				{ $group: { _id: "$models.key", count: { $sum: 1 } } },
			])
			.toArray(),
		findNewest(db.collection<RootStatsDocument>(collections.stats), {
			scope: StatsScope.Root,
		}),
		markedScenarioIds(),
	]);
	const rows = root?.models ?? [];
	const affected = rows.some((row) =>
		row.scenarios.some((scenario) => marked.has(scenario)),
	);
	const liveSpeed = affected ? await liveScenarioSpeed(db) : null;
	const speed = new Map<string, number>();
	for (const row of rows) {
		if (typeof row.key !== "string" || typeof row.avg_tps !== "number") {
			continue;
		}
		const usesMarked = row.scenarios.some((scenario) => marked.has(scenario));
		if (!usesMarked) {
			speed.set(row.key, row.avg_tps);
			continue;
		}
		const next = liveSpeed?.get(row.key);
		if (typeof next === "number") {
			speed.set(row.key, next);
		}
	}
	return {
		results: countMap(resultRows),
		scores: countMap(scoreRows),
		speed,
	};
}

async function liveScenarioSpeed(
	db: Awaited<ReturnType<typeof getDb>>,
): Promise<Map<string, number>> {
	const documents = await db
		.collection(collections.stats)
		.find(liveFilter({ scope: StatsScope.Scenario }))
		.toArray();
	const newest = pickNewestBy(documents, (document) =>
		typeof document.scenario === "string" ? document.scenario : "",
	);
	const totals = new Map<string, { weighted: number; weight: number }>();
	for (const document of newest) {
		if (!Array.isArray(document.models)) {
			continue;
		}
		for (const row of document.models) {
			if (!row || typeof row !== "object") {
				continue;
			}
			const key = "key" in row ? row.key : "";
			const avg = "avg_tps" in row ? row.avg_tps : null;
			const seconds = "total_seconds" in row ? row.total_seconds : 0;
			if (typeof key !== "string" || !key || typeof avg !== "number") {
				continue;
			}
			const current = totals.get(key) ?? { weighted: 0, weight: 0 };
			if (typeof seconds === "number" && seconds > 0) {
				current.weighted += avg * seconds;
				current.weight += seconds;
			} else {
				current.weighted += avg;
				current.weight += 1;
			}
			totals.set(key, current);
		}
	}
	const speed = new Map<string, number>();
	for (const [key, total] of totals) {
		if (total.weight > 0) {
			speed.set(key, total.weighted / total.weight);
		}
	}
	return speed;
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
		paramsNumber: storedParamsNumber(document),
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
		const byCount = compareDescending(
			storedParamsNumber(left),
			storedParamsNumber(right),
		);
		if (byCount !== 0) {
			return byCount;
		}
		const byFile = compareDescending(fileGb(left), fileGb(right));
		if (byFile !== 0) {
			return byFile;
		}
		const byName = sortName(left).localeCompare(sortName(right));
		if (byName !== 0) {
			return byName;
		}
		return left.key.localeCompare(right.key);
	});
	return sorted;
}

function storedParamsNumber(model: ModelDocument): number | null {
	if (
		typeof model.params_number === "number" &&
		Number.isFinite(model.params_number)
	) {
		return model.params_number;
	}
	return extractParamsNumber(model.display_name, model.params);
}

function fileGb(model: ModelDocument): number | null {
	return typeof model.size_gb === "number" && Number.isFinite(model.size_gb)
		? model.size_gb
		: null;
}

function compareDescending(left: number | null, right: number | null): number {
	const leftValue = left ?? Number.NEGATIVE_INFINITY;
	const rightValue = right ?? Number.NEGATIVE_INFINITY;
	if (leftValue === rightValue) {
		return 0;
	}
	return leftValue < rightValue ? 1 : -1;
}

function sortName(model: ModelDocument): string {
	return (model.display_name || model.key || "").toLowerCase();
}
