import { asScenarioMode } from "../../../shared/types/scenario.js";
import { pythonTitle } from "./names.js";
import type {
	ScenarioCompletion,
	ScenarioRecord,
	ScenarioSettings,
	ScenarioSource,
} from "./types.js";

export function assembleScenario(
	source: ScenarioSource,
	completion: ScenarioCompletion,
	savedModes: ReadonlyMap<string, string>,
	settings: ScenarioSettings,
): ScenarioRecord {
	const named = displayFields(source);
	return {
		scenario: source.id,
		name: named.name,
		description: named.description,
		ready: isReady(source, settings),
		status: completion.status,
		mode: asScenarioMode(savedModes.get(source.id) ?? settings.defaultMode),
		lastRun: completion.lastRun,
	};
}

function isReady(source: ScenarioSource, settings: ScenarioSettings): boolean {
	if (settings.requireTestJson && !source.testFileExists) {
		return false;
	}
	if (settings.requireAtLeastOneQuestion && !source.hasQuestions) {
		return false;
	}
	return true;
}

function displayFields(source: ScenarioSource): {
	name: string;
	description: string;
} {
	const test = source.test;
	if (!test) {
		return { name: source.id, description: "" };
	}
	if (test.name) {
		return { name: test.name, description: test.description };
	}
	if (test.test) {
		return { name: pythonTitle(test.test), description: test.description };
	}
	return { name: source.id, description: test.description };
}
