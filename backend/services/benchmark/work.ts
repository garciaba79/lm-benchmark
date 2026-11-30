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
