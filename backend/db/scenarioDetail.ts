/**
 * Read and save the current unmarked copy of one scenario.
 *
 * A copy that a result already records is left in place. The save inserts
 * the next dated copy. A copy with no result is updated in place.
 */

import type { Document } from "mongodb";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import type {
	ScenarioDetail,
	ScenarioDraft,
} from "../../shared/types/scenarioView.js";
import { messages } from "../services/messages.js";
import { assertWorkflowIdle } from "../services/process/busy.js";
import { wipeScenarioContent } from "./associated.js";
import { getDb } from "./connection.js";
import { versionMillis } from "./current.js";
import { isRecord } from "./documents.js";
import { storedContextSize } from "./inferenceOverrides.js";
import { liveFilter, retentionDays } from "./scenarioDeletion.js";
import { describeInference } from "./scenarioViews.js";
import { collections } from "./setup-indexes.js";

export class ScenarioDraftError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ScenarioDraftError";
	}
}

export async function getScenarioDetail(
	scenarioId: string,
): Promise<ScenarioDetail | null> {
	const copies = await liveCopies(scenarioId);
	const current = newest(copies);
	if (!current) {
		return null;
	}
	return toDetail(
		current,
		scenarioId,
		versionOf(copies, current),
		await versionIsUsed(scenarioId, current.created),
		await retentionDays(),
	);
}

export async function saveScenarioDraft(
	scenarioId: string,
	body: unknown,
): Promise<ScenarioDetail | null> {
	await assertWorkflowIdle();
	const draft = parseDraft(body);
	if (!draft) {
		throw new ScenarioDraftError(messages.scenarios.invalidDraft);
	}
	const copies = await liveCopies(scenarioId);
	const current = newest(copies);
	if (!current) {
		return null;
	}
	const prompt = draft.systemPrompt.trim();
	const questions = draft.questions.map((question) => question.trim());
	const storedSystem = prompt || null;
	const test = nextTest(current.test, draft.name, draft.description, prompt);
	const contextSize =
		draft.contextSize !== undefined
			? draft.contextSize
			: storedContextSize(current);
	const fields: Record<string, unknown> = {
		name: draft.name,
		description: draft.description,
		questions,
		test,
		system_prompt: storedSystem,
		context_size: contextSize,
	};
	if (
		contentChanged(current, {
			questions,
			systemPrompt: storedSystem,
			contextSize,
		})
	) {
		await wipeScenarioContent(scenarioId);
	}
	const db = await getDb();
	await db
		.collection(collections.scenarios)
		.updateOne(
			{ _id: current._id as unknown as Document["_id"] },
			{ $set: fields, $unset: { inference: "", mode: "" } },
		);
	return getScenarioDetail(scenarioId);
}

function contentChanged(
	current: ScenarioDocument,
	next: {
		questions: string[];
		systemPrompt: string | null;
		contextSize: number | null;
	},
): boolean {
	const questions = Array.isArray(current.questions) ? current.questions : [];
	if (
		questions.length !== next.questions.length ||
		questions.some(
			(question, index) => question.trim() !== next.questions[index],
		)
	) {
		return true;
	}
	const prompt =
		typeof current.system_prompt === "string" && current.system_prompt.trim()
			? current.system_prompt.trim()
			: null;
	if (prompt !== next.systemPrompt) {
		return true;
	}
	return storedContextSize(current) !== next.contextSize;
}

async function liveCopies(scenarioId: string): Promise<ScenarioDocument[]> {
	const db = await getDb();
	return db
		.collection<ScenarioDocument>(collections.scenarios)
		.find(liveFilter({ scenario: scenarioId, catalog: { $ne: false } }))
		.toArray();
}

async function versionIsUsed(
	scenarioId: string,
	created: string,
): Promise<boolean> {
	const db = await getDb();
	const found = await db.collection(collections.results).findOne(
		liveFilter({
			scenario: scenarioId,
			"scenario_version.created": created,
		}),
		{ projection: { _id: 1 } },
	);
	return found !== null;
}

function toDetail(
	document: ScenarioDocument,
	scenarioId: string,
	version: number,
	used: boolean,
	days: number,
): ScenarioDetail {
	const questions = Array.isArray(document.questions) ? document.questions : [];
	const inference = describeInference(document.inference);
	return {
		id: document._id,
		scenario: scenarioId,
		name: document.name,
		description: document.description,
		version,
		created: document.created,
		systemPrompt: displayText(effectiveSystemPrompt(document)),
		questions: questions.map((text, index) => ({
			number: index + 1,
			file: `question${index + 1}.md`,
			text: displayText(text),
		})),
		inference: inference.label,
		inferenceValues: inference.values,
		used,
		retentionDays: days,
	};
}

function displayText(value: string): string {
	return value.replaceAll("\r\n", "\n").replaceAll("\r", "\n").trim();
}

function effectiveSystemPrompt(document: ScenarioDocument): string {
	const test = isRecord(document.test) ? document.test : null;
	if (test?.system_prompt === false) {
		return "";
	}
	if (test && typeof test.system === "string" && test.system.trim()) {
		return test.system.trim();
	}
	if (typeof document.system_prompt === "string") {
		return document.system_prompt.trim();
	}
	return "";
}

function nextTest(
	current: unknown,
	name: string,
	description: string,
	prompt: string,
): Record<string, unknown> {
	const test = isRecord(current) ? { ...current } : {};
	test.name = name;
	test.description = description;
	delete test.system;
	if (prompt) {
		if (test.system_prompt === false) {
			delete test.system_prompt;
		}
	} else {
		test.system_prompt = false;
	}
	return test;
}

function parseDraft(body: unknown): ScenarioDraft | null {
	if (!isRecord(body)) {
		return null;
	}
	if (typeof body.name !== "string" || !body.name.trim()) {
		return null;
	}
	if (typeof body.description !== "string") {
		return null;
	}
	if (typeof body.systemPrompt !== "string") {
		return null;
	}
	if (!Array.isArray(body.questions)) {
		return null;
	}
	const questions: string[] = [];
	for (const question of body.questions) {
		if (typeof question !== "string") {
			return null;
		}
		questions.push(question);
	}
	const inference = cleanInference("inference" in body ? body.inference : null);
	if (inference === undefined) {
		return null;
	}
	const contextSize = readContextSize(body);
	if (contextSize === undefined && "contextSize" in body) {
		return null;
	}
	return {
		name: body.name.trim(),
		description: body.description.trim(),
		systemPrompt: body.systemPrompt,
		questions,
		inference: inference ?? {},
		...(contextSize !== undefined ? { contextSize } : {}),
	};
}

function readContextSize(
	body: Record<string, unknown>,
): number | null | undefined {
	if (!("contextSize" in body)) {
		return undefined;
	}
	if (body.contextSize === null) {
		return null;
	}
	if (
		typeof body.contextSize === "number" &&
		Number.isFinite(body.contextSize) &&
		body.contextSize > 0
	) {
		return body.contextSize;
	}
	return undefined;
}

function cleanInference(
	value: unknown,
): Record<string, string | number> | null | undefined {
	if (value === null) {
		return null;
	}
	if (!isRecord(value)) {
		return undefined;
	}
	const next: Record<string, string | number> = {};
	for (const [key, item] of Object.entries(value)) {
		if (!key.trim() || key.startsWith("$")) {
			return undefined;
		}
		if (typeof item === "number" && Number.isFinite(item)) {
			next[key] = item;
			continue;
		}
		if (typeof item === "string") {
			if (item.trim()) {
				next[key] = item.trim();
			}
			continue;
		}
		return undefined;
	}
	return Object.keys(next).length > 0 ? next : null;
}

function newest(documents: ScenarioDocument[]): ScenarioDocument | null {
	let selected: ScenarioDocument | null = null;
	for (const document of documents) {
		if (!selected || copyMillis(document) >= copyMillis(selected)) {
			selected = document;
		}
	}
	return selected;
}

function versionOf(
	documents: ScenarioDocument[],
	current: ScenarioDocument,
): number {
	const ordered = [...documents].sort(
		(left, right) => copyMillis(left) - copyMillis(right),
	);
	const index = ordered.findIndex((document) => document._id === current._id);
	return index >= 0 ? index + 1 : ordered.length;
}

function copyMillis(document: ScenarioDocument): number {
	return versionMillis({
		created: document.created,
		last_run: document.last_run,
	});
}
