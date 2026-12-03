import {
	ScenarioMode,
	ScenarioStatus,
} from "../../../shared/types/scenario.js";

export { ScenarioMode, ScenarioStatus };

export type TestFields = {
	name: string;
	test: string;
	description: string;
};

export type ScenarioSource = {
	id: string;
	hasQuestions: boolean;
	testFileExists: boolean;
	test: TestFields | null;
};

export type ScenarioCompletion = {
	status: ScenarioStatus;
	lastRun: string | null;
};

export type ScenarioRecord = {
	scenario: string;
	name: string;
	description: string;
	ready: boolean;
	status: ScenarioStatus;
	mode: ScenarioMode;
	lastRun: string | null;
};

export type ScenarioSettings = {
	defaultMode: ScenarioMode;
	requireTestJson: boolean;
	requireAtLeastOneQuestion: boolean;
};
