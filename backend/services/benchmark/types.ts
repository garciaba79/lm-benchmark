import type { ScenarioMode } from "../config.js";
import type { LooseRecord } from "./records.js";

export type RunOptions = {
	dryRun?: boolean;
	scenario?: string;
	forceMode?: ScenarioMode;
};

export type ScenarioEntry = {
	scenario: string;
	ready: boolean;
	mode: string;
};

export type ScenarioVersionRef = {
	scenario: string;
	created: string;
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
