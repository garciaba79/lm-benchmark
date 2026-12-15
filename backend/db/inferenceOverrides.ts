/**
 * One override document per scenario and model.
 * The document stores only values that differ from the LM Studio values
 * the client sends. An empty difference deletes the document.
 * Creating, changing, or removing an override hard-deletes that pair's result.
 */

import type {
	InferenceOverrideDocument,
	InferenceValue,
} from "../../shared/types/inferenceOverride.js";
import { assertWorkflowIdle } from "../services/process/busy.js";
import { deleteResult } from "./associated.js";
import { getDb } from "./connection.js";
import { insertNewDocument } from "./documentId.js";
import { isRecord } from "./documents.js";
import { collections } from "./setup-indexes.js";

export async function listInferenceOverrides(
	scenarioId?: string,
): Promise<InferenceOverrideDocument[]> {
	const db = await getDb();
	const filter = scenarioId ? { scenario: scenarioId } : {};
	const documents = await db
		.collection<InferenceOverrideDocument>(collections.inferenceOverrides)
		.find(filter)
		.sort({ scenario: 1, key: 1 })
		.toArray();
	return documents;
}

export async function readInferenceOverride(
	scenarioId: string,
	modelKey: string,
): Promise<InferenceOverrideDocument | null> {
	const db = await getDb();
	return db
		.collection<InferenceOverrideDocument>(collections.inferenceOverrides)
		.findOne({ scenario: scenarioId, key: modelKey });
}

export async function upsertInferenceOverride(
	scenarioId: string,
	modelKey: string,
	values: Record<string, InferenceValue>,
	defaults: Record<string, InferenceValue>,
): Promise<void> {
	await assertWorkflowIdle();
	const inference = differences(values, defaults);
	const db = await getDb();
	const collection = db.collection(collections.inferenceOverrides);
	const current = await collection.findOne({
		scenario: scenarioId,
		key: modelKey,
	});
	if (Object.keys(inference).length === 0) {
		if (!current) {
			return;
		}
		await collection.deleteOne({ _id: current._id });
		await deleteResult(scenarioId, modelKey);
		return;
	}
	if (current && sameInference(recordOf(current.inference), inference)) {
		return;
	}
	await replaceOverride(scenarioId, modelKey, inference);
	await deleteResult(scenarioId, modelKey);
}

export async function deleteInferenceOverride(
	scenarioId: string,
	modelKey: string,
): Promise<boolean> {
	await assertWorkflowIdle();
	const db = await getDb();
	const result = await db.collection(collections.inferenceOverrides).deleteOne({
		scenario: scenarioId,
		key: modelKey,
	});
	if (result.deletedCount === 0) {
		return false;
	}
	await deleteResult(scenarioId, modelKey);
	return true;
}

export function contextSizeFrom(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value) && value > 0) {
		return value;
	}
	return null;
}

export function storedContextSize(document: {
	context_size?: unknown;
	inference?: unknown;
}): number | null {
	const stored = contextSizeFrom(document.context_size);
	if (stored !== null) {
		return stored;
	}
	if (!isRecord(document.inference)) {
		return null;
	}
	return contextSizeFrom(document.inference.context_length);
}

function differences(
	values: Record<string, InferenceValue>,
	defaults: Record<string, InferenceValue>,
): Record<string, InferenceValue> {
	const next: Record<string, InferenceValue> = {};
	for (const [key, value] of Object.entries(values)) {
		if (!key.trim() || key.startsWith("$")) {
			continue;
		}
		if (Object.is(value, defaults[key])) {
			continue;
		}
		next[key] = value;
	}
	return next;
}

function sameInference(
	left: Record<string, InferenceValue>,
	right: Record<string, InferenceValue>,
): boolean {
	const leftKeys = Object.keys(left).sort();
	const rightKeys = Object.keys(right).sort();
	if (leftKeys.length !== rightKeys.length) {
		return false;
	}
	return leftKeys.every((key, index) => {
		return key === rightKeys[index] && Object.is(left[key], right[key]);
	});
}

function recordOf(value: unknown): Record<string, InferenceValue> {
	if (!isRecord(value)) {
		return {};
	}
	const next: Record<string, InferenceValue> = {};
	for (const [key, item] of Object.entries(value)) {
		if (
			typeof item === "string" ||
			typeof item === "boolean" ||
			(typeof item === "number" && Number.isFinite(item))
		) {
			next[key] = item;
		}
	}
	return next;
}

async function replaceOverride(
	scenarioId: string,
	modelKey: string,
	inference: Record<string, InferenceValue>,
): Promise<void> {
	const db = await getDb();
	const collection = db.collection(collections.inferenceOverrides);
	const current = await collection.findOne({
		scenario: scenarioId,
		key: modelKey,
	});
	const body = {
		scenario: scenarioId,
		key: modelKey,
		inference,
		updated: new Date().toISOString(),
	};
	if (current?._id) {
		await collection.replaceOne(
			{ _id: current._id },
			{ ...body, _id: current._id },
		);
		return;
	}
	await insertNewDocument(collection, body);
}
