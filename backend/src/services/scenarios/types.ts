export type ScenarioStatus = "none" | "partial" | "complete";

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
	mode: string;
	lastRun: string | null;
};

export type ScenarioSettings = {
	defaultMode: string;
	requireTestJson: boolean;
	requireAtLeastOneQuestion: boolean;
};
