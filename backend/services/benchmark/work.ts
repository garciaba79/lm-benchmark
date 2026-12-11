import type { ScenarioEntry, ScenarioWork } from "./types.js";

export function selectWork(
	scenarios: readonly ScenarioEntry[],
	forceMode: string | null,
	defaultMode: string,
	hasResult: (scenarioId: string) => boolean,
	load: (scenarioId: string) => ScenarioWork | null,
): ScenarioWork[] {
	const work: ScenarioWork[] = [];
	for (const scenario of scenarios) {
		const mode = forceMode || scenario.mode || defaultMode;
		if (mode === "none" || !scenario.ready) {
			continue;
		}
		if (mode === "update" && hasResult(scenario.scenario)) {
			continue;
		}
		const item = load(scenario.scenario);
		if (!item || item.questions.length === 0) {
			continue;
		}
		work.push(item);
	}
	work.sort((left, right) => {
		const a = left.context ?? -1;
		const b = right.context ?? -1;
		return b - a;
	});
	return work;
}

export function pickScenarios(
	scenarios: readonly ScenarioEntry[],
	ids: readonly string[],
): { selected: ScenarioEntry[]; missing: string[] } {
	const wanted = new Set<string>();
	for (const id of ids) {
		const normalized = normalizeScenarioId(id);
		if (normalized) {
			wanted.add(normalized);
		}
	}
	const selected: ScenarioEntry[] = [];
	const found = new Set<string>();
	for (const scenario of scenarios) {
		const id = normalizeScenarioId(scenario.scenario);
		if (!wanted.has(id) || found.has(id)) {
			continue;
		}
		found.add(id);
		selected.push(scenario);
	}
	const missing: string[] = [];
	for (const id of wanted) {
		if (!found.has(id)) {
			missing.push(id);
		}
	}
	return { selected, missing };
}

export function filterScenarios(
	scenarios: readonly ScenarioEntry[],
	scenarioId: string,
): ScenarioEntry[] | null {
	const target = normalizeScenarioId(scenarioId);
	const matches = scenarios.filter(
		(scenario) => normalizeScenarioId(scenario.scenario) === target,
	);
	return matches.length > 0 ? matches : null;
}

export function normalizeScenarioId(scenarioId: string): string {
	return scenarioId.replaceAll("\\", "/").trim();
}
