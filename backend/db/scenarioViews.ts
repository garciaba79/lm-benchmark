/**
 * Read scenario documents for the Scenarios page.
 * The current row is the newest copy that is not marked for deletion.
 * When every copy is marked, the newest marked copy is the row.
 * This read does not call LM Studio.
 */

import type { ScenarioDocument } from "../../shared/types/scenario.js";
import type {
	ScenarioInferenceLabel,
	ScenarioListFilter,
	ScenarioListItem,
	ScenarioListPayload,
} from "../../shared/types/scenarioView.js";
import { getDb } from "./connection.js";
import { versionMillis } from "./current.js";
import { retentionDays } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";

const descriptionLimit = 200;

export async function listScenarioViews(
	filter: ScenarioListFilter,
): Promise<ScenarioListPayload> {
	const db = await getDb();
	const documents = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.find({})
		.toArray();
	const rows = buildRows(documents, filter);
	const days = await retentionDays();
	return {
		filter,
		retentionDays: days,
		scenarios: rows,
	};
}

function buildRows(
	documents: ScenarioDocument[],
	filter: ScenarioListFilter,
): ScenarioListItem[] {
	const grouped = new Map<string, ScenarioDocument[]>();
	for (const document of documents) {
		if (!document.scenario) {
			continue;
		}
		const copies = grouped.get(document.scenario) ?? [];
		copies.push(document);
		grouped.set(document.scenario, copies);
	}
	const rows: ScenarioListItem[] = [];
	for (const [scenario, copies] of grouped) {
		const listed = copies.filter((document) => document.catalog !== false);
		if (listed.length === 0) {
			continue;
		}
		const ordered = [...listed].sort(
			(left, right) => copyMillis(left) - copyMillis(right),
		);
		const live = ordered.filter((document) => !deletedAt(document.deleted_at));
		const active = live.length > 0;
		if (filter === "active" && !active) {
			continue;
		}
		if (filter === "deleted" && active) {
			continue;
		}
		const shown = active ? newest(live) : newest(ordered);
		const versionList = active ? live : ordered;
		const version = versionList.findIndex(
			(document) => document._id === shown._id,
		);
		rows.push(toItem(shown, scenario, version + 1, active));
	}
	rows.sort((left, right) => compareText(left.name, right.name));
	return rows;
}

function toItem(
	document: ScenarioDocument,
	scenario: string,
	version: number,
	active: boolean,
): ScenarioListItem {
	const name = displayName(document, scenario);
	return {
		id: document._id,
		scenario,
		name,
		description: preview(document.description),
		version,
		inference: describeInference(document.inference).label,
		active,
		deletedAt: deletedAt(document.deleted_at),
	};
}

function newest(documents: ScenarioDocument[]): ScenarioDocument {
	const first = documents[0];
	if (!first) {
		throw new Error("Scenario copy is missing.");
	}
	let selected = first;
	for (const document of documents) {
		if (copyMillis(document) >= copyMillis(selected)) {
			selected = document;
		}
	}
	return selected;
}

function copyMillis(document: ScenarioDocument): number {
	return versionMillis({
		created: document.created,
		last_run: document.last_run,
	});
}

function displayName(document: ScenarioDocument, scenario: string): string {
	if (document.name.trim()) {
		return document.name.trim();
	}
	if (document.scenario_name.trim()) {
		return document.scenario_name.trim();
	}
	return scenario;
}

function preview(value: string): string {
	const text = value.trim();
	if (text.length <= descriptionLimit) {
		return text;
	}
	return `${text.slice(0, descriptionLimit).trimEnd()}…`;
}

export function describeInference(value: unknown): {
	label: ScenarioInferenceLabel;
	values: Record<string, string | number>;
} {
	const values: Record<string, string | number> = {};
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return { label: "default", values };
	}
	const record = value as Record<string, unknown>;
	for (const [key, setting] of Object.entries(record)) {
		if (typeof setting === "number" && Number.isFinite(setting)) {
			values[key] = setting;
			continue;
		}
		if (typeof setting === "string" && setting.trim()) {
			values[key] = setting.trim();
		}
	}
	return {
		label: Object.keys(values).length > 0 ? "custom" : "default",
		values,
	};
}

function deletedAt(value: unknown): string | null {
	if (typeof value === "string" && value) {
		return value;
	}
	return null;
}

function compareText(left: string, right: string): number {
	if (left < right) {
		return -1;
	}
	if (left > right) {
		return 1;
	}
	return 0;
}
