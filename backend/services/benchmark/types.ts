import type { ScenarioVersionRef } from "../../../shared/types/common.js";
import type { ScenarioMode } from "../config.js";
import type { LooseRecord } from "./records.js";

export type { ScenarioVersionRef };

export type RunOptions = {
	dryRun?: boolean;
	/** One scenario id. The shell flag. */
	scenario?: string;
	/** Scenario ids for this run. Omit to run every active scenario. */
	scenarios?: string[];
	/** Active model keys for this run. Omit to run every active model. */
	models?: string[];
	forceMode?: ScenarioMode;
};

export type ScenarioEntry = {
	scenario: string;
	ready: boolean;
	mode: string;
};

export type ScenarioInputs = {
	questions: string[];
	testInfo: unknown;
	inference: unknown;
	systemText: string | null;
	scenarioVersion?: ScenarioVersionRef | null;
};

export type ScenarioWork = {
	name: string;
	questions: string[];
	systemPrompt: string | null;
	inference: LooseRecord;
	context: number | null;
	testInfo: LooseRecord;
	scenarioVersion: ScenarioVersionRef | null;
	scenarioSettings: LooseRecord;
};

export type Turn = {
	user: string;
	assistant: string;
	statsLine: string;
};

export type ChatMessage = {
	role: "system" | "user" | "assistant";
	content: string;
};

export type RamUpdate = {
	used_ram: boolean;
	peak_ram_gb: number | null;
};

export type UnitFile = {
	name: string;
	content: string;
};

export type ScenarioStatsFile = {
	scenario: string;
	stats: unknown;
};
