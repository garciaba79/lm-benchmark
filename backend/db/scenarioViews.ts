/**
 * Read scenario documents for the Scenarios page.
 * Active means the scenario is not marked inactive.
 * This read does not call LM Studio.
 */

import type { AppSettingsDocument } from "../../shared/types/appSettings.js";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import {
	type ScenarioEvaluationStatus,
	type ScenarioListFilter,
	type ScenarioListItem,
	type ScenarioListPayload,
	scenarioEvaluationStatus,
} from "../../shared/types/scenarioView.js";
import { getDb } from "./connection.js";
import {
	liveFilter,
	retentionDays,
	scenarioIsActive,
} from "./scenarioDeletion.js";
import { scenarioPath } from "./scenarioKey.js";
import { ensureSettingsDocument } from "./settings/store.js";
import { collections } from "./setup-indexes.js";

const descriptionLimit = 200;

export async function listScenarioViews(
	filter: ScenarioListFilter,
): Promise<ScenarioListPayload> {
	const db = await getDb();
	const documents = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.find({ catalog: { $ne: false } })
		.toArray();
	const rows = buildRows(documents, filter);
	const counts = await loadCounts(rows.map((row) => row.scenario));
	const days = await retentionDays();
	return {
		filter,
		retentionDays: days,
		scenarios: rows.map((row) => {
			const count = counts.byScenario.get(row.scenario);
			return {
				...row,
				resultCount: count?.resultCount ?? 0,
				activeModelCount: counts.activeModelCount,
				evaluation: count?.evaluation ?? "unstarted",
			};
		}),
	};
}

function buildRows(
	documents: ScenarioDocument[],
	filter: ScenarioListFilter,
): ScenarioListItem[] {
	const rows: ScenarioListItem[] = [];
	for (const document of documents) {
		if (!document.scenario) {
			continue;
		}
		const active = scenarioIsActive(document);
		if (filter === "active" && !active) {
			continue;
		}
		if ((filter === "inactive" || filter === "deleted") && active) {
			continue;
		}
		rows.push(toItem(document, active));
	}
	rows.sort((left, right) => compareText(left.name, right.name));
	return rows;
}

function toItem(document: ScenarioDocument, active: boolean): ScenarioListItem {
	const name = displayName(document);
	const category = document.category?.trim() ?? "";
	return {
		id: document._id,
		scenario: document.scenario,
		name,
		description: preview(document.description),
		category,
		path:
			document.scenario.trim() ||
			scenarioPath(category, name, document.scenario),
		contextSize: readContextSize(document.context_size),
		questionCount: questionCount(document.questions),
		resultCount: 0,
		activeModelCount: 0,
		evaluation: "unstarted",
		active,
	};
}

interface ScenarioCounts {
	resultCount: number;
	evaluation: ScenarioEvaluationStatus;
}

interface CountLoad {
	activeModelCount: number;
	byScenario: Map<string, ScenarioCounts>;
}

/**
 * Results and evaluation coverage count active models only.
 * A model is evaluated when the Settings evaluation model's score
 * row or evaluation record names that model. Imported scores store
 * the model key on the score row and may omit the result link.
 */
async function loadCounts(keys: readonly string[]): Promise<CountLoad> {
	const activeKeys = await loadActiveModelKeys();
	const activeModelCount = activeKeys.size;
	const byScenario = new Map<string, ScenarioCounts>();
	if (keys.length === 0) {
		return { activeModelCount, byScenario };
	}
	const settings = await ensureSettingsDocument();
	const judge = judgeFromSettings(settings);
	const newest = await loadNewestResults(keys, activeKeys);
	const covered = await loadEvaluatedModels(keys, judge);
	for (const scenario of keys) {
		let resultCount = 0;
		let evaluated = 0;
		const models = covered.get(scenario);
		for (const modelKey of activeKeys) {
			if (newest.has(pairKey(scenario, modelKey))) {
				resultCount += 1;
			}
			if (models?.has(modelKey)) {
				evaluated += 1;
			}
		}
		byScenario.set(scenario, {
			resultCount,
			evaluation: scenarioEvaluationStatus(evaluated, activeModelCount),
		});
	}
	return { activeModelCount, byScenario };
}

async function loadActiveModelKeys(): Promise<Set<string>> {
	const db = await getDb();
	const documents = await db
		.collection(collections.models)
		.find({ active: true }, { projection: { key: 1 } })
		.toArray();
	const keys = new Set<string>();
	for (const document of documents) {
		if (typeof document.key === "string" && document.key) {
			keys.add(document.key);
		}
	}
	return keys;
}

async function loadNewestResults(
	scenarios: readonly string[],
	activeKeys: ReadonlySet<string>,
): Promise<Map<string, string>> {
	const db = await getDb();
	const documents = await db
		.collection(collections.results)
		.find(liveFilter({ scenario: { $in: [...scenarios] } }), {
			projection: { scenario: 1, key: 1, created: 1 },
		})
		.toArray();
	const newest = new Map<string, string>();
	for (const document of documents) {
		const scenario =
			typeof document.scenario === "string" ? document.scenario : "";
		const key = typeof document.key === "string" ? document.key : "";
		const created =
			typeof document.created === "string" ? document.created : "";
		if (!scenario || !key || !created || !activeKeys.has(key)) {
			continue;
		}
		const id = pairKey(scenario, key);
		const previous = newest.get(id);
		if (!previous || created > previous) {
			newest.set(id, created);
		}
	}
	return newest;
}

interface JudgeTarget {
	provider: string;
	model: string;
}

async function loadEvaluatedModels(
	scenarios: readonly string[],
	judge: JudgeTarget,
): Promise<Map<string, Set<string>>> {
	const covered = new Map<string, Set<string>>();
	if (!judge.model) {
		return covered;
	}
	const db = await getDb();
	const scoreDocuments = await db
		.collection(collections.scores)
		.find(
			liveFilter({
				scenario: { $in: [...scenarios] },
				judge_model: judge.model,
			}),
			{
				projection: {
					scenario: 1,
					provider: 1,
					created: 1,
					models: 1,
					results: 1,
				},
			},
		)
		.toArray();
	const evaluationDocuments = await db
		.collection(collections.evaluations)
		.find(
			liveFilter({
				scenario: { $in: [...scenarios] },
				model: judge.model,
			}),
			{
				projection: {
					scenario: 1,
					provider: 1,
					created: 1,
					evaluated_keys: 1,
					results: 1,
				},
			},
		)
		.toArray();
	const fromScores = chooseModelKeys(scoreDocuments, judge, keysOnScore);
	const fromEvaluations = chooseModelKeys(
		evaluationDocuments,
		judge,
		keysOnEvaluation,
	);
	addModelKeys(covered, fromScores);
	addModelKeys(covered, fromEvaluations);
	return covered;
}

interface CoverageDocument {
	scenario?: unknown;
	provider?: unknown;
	created?: unknown;
	models?: unknown;
	results?: unknown;
	evaluated_keys?: unknown;
}

function chooseModelKeys(
	documents: readonly object[],
	judge: JudgeTarget,
	keysOf: (document: CoverageDocument) => string[],
): Map<string, string[]> {
	const chosen = new Map<
		string,
		{ exact: boolean; created: string; keys: string[] }
	>();
	for (const item of documents) {
		const document = item as CoverageDocument;
		const scenario =
			typeof document.scenario === "string" ? document.scenario : "";
		if (!scenario) {
			continue;
		}
		const provider =
			typeof document.provider === "string" ? document.provider : "";
		const created =
			typeof document.created === "string" ? document.created : "";
		const exact = provider === judge.provider;
		const previous = chosen.get(scenario);
		const replace =
			!previous ||
			(exact && !previous.exact) ||
			(exact === previous.exact && created >= previous.created);
		if (!replace) {
			continue;
		}
		chosen.set(scenario, { exact, created, keys: keysOf(document) });
	}
	const keys = new Map<string, string[]>();
	for (const [scenario, document] of chosen) {
		keys.set(scenario, document.keys);
	}
	return keys;
}

function keysOnScore(document: CoverageDocument): string[] {
	return [...modelKeys(document.models), ...modelKeys(document.results)];
}

function keysOnEvaluation(document: CoverageDocument): string[] {
	return [
		...modelKeys(document.evaluated_keys),
		...modelKeys(document.results),
	];
}

function modelKeys(value: unknown): string[] {
	if (!Array.isArray(value)) {
		return [];
	}
	const keys: string[] = [];
	for (const item of value) {
		if (typeof item === "string") {
			if (item) {
				keys.push(item);
			}
			continue;
		}
		if (!item || typeof item !== "object") {
			continue;
		}
		const key = (item as { key?: unknown }).key;
		if (typeof key === "string" && key) {
			keys.push(key);
		}
	}
	return keys;
}

function addModelKeys(
	covered: Map<string, Set<string>>,
	sources: ReadonlyMap<string, readonly string[]>,
): void {
	for (const [scenario, keys] of sources) {
		let models = covered.get(scenario);
		if (!models) {
			models = new Set();
			covered.set(scenario, models);
		}
		for (const key of keys) {
			models.add(key);
		}
	}
}

function judgeFromSettings(settings: AppSettingsDocument): JudgeTarget {
	const provider = settings.evaluation.provider;
	if (provider === "lm_studio") {
		return { provider, model: settings.lmStudio.evaluationModel.trim() };
	}
	return { provider, model: settings.providers[provider].model.trim() };
}

function pairKey(left: string, right: string): string {
	return `${left}\u0000${right}`;
}

function questionCount(value: unknown): number {
	if (!Array.isArray(value)) {
		return 0;
	}
	return value.length;
}

function displayName(document: ScenarioDocument): string {
	if (document.name.trim()) {
		return document.name.trim();
	}
	if (document.scenario_name.trim()) {
		return document.scenario_name.trim();
	}
	return document.scenario;
}

function preview(value: string): string {
	const text = value.trim();
	if (text.length <= descriptionLimit) {
		return text;
	}
	return `${text.slice(0, descriptionLimit).trimEnd()}…`;
}

function readContextSize(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value) && value > 0) {
		return value;
	}
	return null;
}

function compareText(left: string, right: string): number {
	return left.localeCompare(right, undefined, { sensitivity: "base" });
}
