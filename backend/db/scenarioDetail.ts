/**
 * Read and save one scenario document.
 *
 * The route id is the document id. The stored `scenario` key is
 * `category/name` and is updated when either changes. That change does not
 * clear results. Questions, the system prompt, and context size do.
 * The editor does not write the question folder and does not store inference.
 */

import type { Document } from "mongodb";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import type {
	ScenarioCategory,
	ScenarioDetail,
	ScenarioDraft,
} from "../../shared/types/scenarioView.js";
import { messages } from "../services/messages.js";
import { assertWorkflowIdle } from "../services/process/busy.js";
import { wipeScenarioContent } from "./associated.js";
import { getDb } from "./connection.js";
import { documentId } from "./documentId.js";
import { isRecord } from "./documents.js";
import { storedContextSize } from "./inferenceOverrides.js";
import { retentionDays, scenarioIsActive } from "./scenarioDeletion.js";
import {
	isDocumentId,
	nextScenarioKey,
	normalizeCategory,
	normalizeScenarioName,
	scenarioKey,
	scenarioPath,
} from "./scenarioKey.js";
import { renameScenarioKey, ScenarioKeyError } from "./scenarioRename.js";
import { collections } from "./setup-indexes.js";

export class ScenarioDraftError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ScenarioDraftError";
	}
}

export async function getScenarioDetail(
	id: string,
): Promise<ScenarioDetail | null> {
	const current = await findScenario(id);
	if (!current || current.catalog === false) {
		return null;
	}
	return toDetail(current, await retentionDays());
}

export async function listScenarioCategories(
	exceptId?: string,
): Promise<ScenarioCategory[]> {
	const db = await getDb();
	const documents = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.find({ catalog: { $ne: false } }, { projection: { _id: 1, category: 1 } })
		.toArray();
	const counts = new Map<string, number>();
	for (const document of documents) {
		if (exceptId && document._id === exceptId) {
			continue;
		}
		const name = normalizeCategory(document.category ?? "");
		if (!name) {
			continue;
		}
		counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	return [...counts.entries()]
		.sort((left, right) => left[0].localeCompare(right[0]))
		.map(([name, count]) => ({ name, count }));
}

export async function createScenario(body: unknown): Promise<ScenarioDetail> {
	await assertWorkflowIdle();
	const draft = parseDraft(body);
	if (!draft) {
		throw new ScenarioDraftError(messages.scenarios.invalidDraft);
	}
	const key = scenarioKey(draft.category, draft.name);
	if (!key) {
		throw new ScenarioDraftError(messages.scenarios.invalidDraft);
	}
	const db = await getDb();
	const scenarios = db.collection(collections.scenarios);
	const taken = await scenarios.findOne(
		{ scenario: key },
		{ projection: { _id: 1 } },
	);
	if (taken) {
		throw new ScenarioKeyError(messages.scenarios.keyTaken);
	}
	const id = documentId();
	const now = new Date().toISOString();
	await scenarios.insertOne({
		_id: id,
		scenario: key,
		name: draft.name,
		description: draft.description,
		category: normalizeCategory(draft.category),
		scenario_name: normalizeScenarioName(draft.name),
		ready: false,
		status: "none",
		last_run: null,
		created: now,
		catalog: true,
		position: null,
		questions: draft.questions,
		test: nextTest(null, draft.name, draft.description, draft.systemPrompt),
		system_prompt: draft.systemPrompt.trim() || null,
		context_size: draft.contextSize,
		folder: null,
		origin: "editor",
		active: true,
	} as unknown as Document);
	const detail = await getScenarioDetail(id);
	if (!detail) {
		throw new ScenarioDraftError(messages.scenarios.saveUnavailable);
	}
	return detail;
}

export async function saveScenarioDraft(
	id: string,
	body: unknown,
): Promise<ScenarioDetail | null> {
	await assertWorkflowIdle();
	const draft = parseDraft(body);
	if (!draft) {
		throw new ScenarioDraftError(messages.scenarios.invalidDraft);
	}
	const current = await findScenario(id);
	if (!current || current.catalog === false) {
		return null;
	}
	if (!scenarioIsActive(current)) {
		throw new ScenarioDraftError(messages.scenarios.inactive);
	}
	const key = nextScenarioKey(current, draft);
	if (!key) {
		throw new ScenarioDraftError(messages.scenarios.invalidDraft);
	}
	const prompt = draft.systemPrompt.trim();
	const questions = draft.questions.map((question) => question.trim());
	const storedSystem = prompt || null;
	const next = {
		questions,
		systemPrompt: storedSystem,
		contextSize: draft.contextSize,
	};
	if (contentChanged(current, next)) {
		await wipeScenarioContent(current.scenario);
	}
	if (key !== current.scenario) {
		await renameScenarioKey(current.scenario, key);
	}
	const db = await getDb();
	await db.collection(collections.scenarios).updateOne(
		{ _id: current._id as unknown as Document["_id"] },
		{
			$set: {
				scenario: key,
				name: draft.name,
				description: draft.description,
				category: normalizeCategory(draft.category),
				scenario_name: normalizeScenarioName(draft.name),
				questions,
				test: nextTest(current.test, draft.name, draft.description, prompt),
				system_prompt: storedSystem,
				context_size: draft.contextSize,
				active: true,
			},
			$unset: { inference: "", mode: "" },
		},
	);
	return getScenarioDetail(current._id);
}

async function findScenario(id: string): Promise<ScenarioDocument | null> {
	const db = await getDb();
	const scenarios = db.collection<ScenarioDocument>(collections.scenarios);
	if (isDocumentId(id)) {
		const byId = await scenarios.findOne({ _id: id });
		if (byId) {
			return byId;
		}
	}
	return scenarios.findOne({ scenario: id });
}

function contentChanged(
	current: ScenarioDocument,
	next: {
		questions: string[];
		systemPrompt: string | null;
		contextSize: number | null;
	},
): boolean {
	const storedQuestions = (
		Array.isArray(current.questions) ? current.questions : []
	).map((question) => displayText(question));
	const nextQuestions = next.questions.map((question) => displayText(question));
	if (
		storedQuestions.length !== nextQuestions.length ||
		storedQuestions.some((question, index) => question !== nextQuestions[index])
	) {
		return true;
	}
	const storedPrompt = displayText(effectiveSystemPrompt(current));
	const nextPrompt = displayText(next.systemPrompt ?? "");
	if (storedPrompt !== nextPrompt) {
		return true;
	}
	return storedContextSize(current) !== next.contextSize;
}

function toDetail(document: ScenarioDocument, days: number): ScenarioDetail {
	const questions = Array.isArray(document.questions) ? document.questions : [];
	const name =
		document.name.trim() || document.scenario_name.trim() || document.scenario;
	const category = document.category?.trim() ?? "";
	return {
		id: document._id,
		scenario: document.scenario,
		name,
		description: document.description,
		category,
		path:
			document.scenario.trim() ||
			scenarioPath(category, name, document.scenario),
		created: document.created,
		systemPrompt: displayText(effectiveSystemPrompt(document)),
		questions: questions.map((text, index) => ({
			number: index + 1,
			text: displayText(text),
		})),
		contextSize: storedContextSize(document),
		active: scenarioIsActive(document),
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
	if (typeof body.category !== "string" || !normalizeCategory(body.category)) {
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
		questions.push(displayText(question));
	}
	const contextSize = readContextSize(body.contextSize);
	if (contextSize === undefined) {
		return null;
	}
	return {
		name: body.name.trim(),
		description: body.description.trim(),
		category: normalizeCategory(body.category),
		systemPrompt: displayText(body.systemPrompt),
		questions,
		contextSize,
	};
}

function readContextSize(value: unknown): number | null | undefined {
	if (value === null || value === "") {
		return null;
	}
	if (typeof value === "number" && Number.isFinite(value) && value > 0) {
		return value;
	}
	return undefined;
}
