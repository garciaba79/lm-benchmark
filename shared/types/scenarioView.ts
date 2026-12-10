/**
 * Public scenario list served to the Scenarios page.
 * One row is the current copy of a scenario path.
 */

export const scenarioListFilters = ["active", "deleted", "all"] as const;

export type ScenarioListFilter = (typeof scenarioListFilters)[number];

export type ScenarioInferenceLabel = "default" | "custom";

export interface ScenarioListItem {
	id: string;
	scenario: string;
	name: string;
	description: string;
	version: number;
	inference: ScenarioInferenceLabel;
	active: boolean;
	deletedAt: string | null;
}

export interface ScenarioListPayload {
	filter: ScenarioListFilter;
	retentionDays: number;
	scenarios: ScenarioListItem[];
}

export const purgeScopes = ["expired", "all"] as const;

export type PurgeScope = (typeof purgeScopes)[number];
