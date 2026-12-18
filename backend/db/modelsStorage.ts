/**
 * MongoDB active-model list.
 *
 * save() receives the models currently in LM Studio. Each one is stored
 * complete, with active true. Models already in the collection but missing
 * from that list are marked inactive. Model documents are not deleted.
 * Model pins for keys that are not in that active list are removed.
 */

import type { AnyBulkWriteOperation } from "mongodb";
import type { ModelDocument } from "../../shared/types/model.js";
import type { ActiveModel } from "../services/models/types.js";
import type { ModelScope } from "../services/storage/activeModels.js";
import { getDb } from "./connection.js";
import { documentId } from "./documentId.js";
import { collections } from "./setup-indexes.js";

const modelFields = [
	"key",
	"display_name",
	"params",
	"quant",
	"bits_per_weight",
	"size_gb",
	"architecture",
	"publisher",
	"format",
	"max_context_length",
	"params_number",
] as const;

export async function hasModelDocuments(): Promise<boolean> {
	const db = await getDb();
	const found = await db
		.collection(collections.models)
		.findOne({}, { projection: { _id: 1 } });
	return found !== null;
}

export async function loadModelDocuments(
	scope: ModelScope = "active",
): Promise<ActiveModel[]> {
	const db = await getDb();
	const collection = db.collection<ModelDocument>(collections.models);
	const filter = scope === "all" ? {} : { active: scope !== "inactive" };
	const documents = await collection
		.find(filter)
		.sort({ position: 1, key: 1 })
		.toArray();
	return documents.map((document) => toModel(document, scope));
}

export async function saveActiveModels(
	models: readonly ActiveModel[],
): Promise<void> {
	const db = await getDb();
	const collection = db.collection<ModelDocument>(collections.models);
	const keys = models.flatMap((model) =>
		typeof model.key === "string" && model.key ? [model.key] : [],
	);
	const existing = await collection
		.find({ key: { $in: keys } })
		.project({ key: 1, _id: 1 })
		.toArray();
	const knownIds = new Map<string, string>();
	for (const document of existing) {
		if (typeof document.key === "string" && typeof document._id === "string") {
			knownIds.set(document.key, document._id);
		}
	}
	const documents = models.flatMap((model, position) => {
		if (typeof model.key !== "string" || !model.key) {
			return [];
		}
		return [
			modelDocument(model, position, knownIds.get(model.key) ?? documentId()),
		];
	});
	if (documents.length > 0) {
		const writes: AnyBulkWriteOperation<ModelDocument>[] = documents.map(
			(document) => ({
				replaceOne: {
					filter: { key: document.key },
					replacement: document,
					upsert: true,
				},
			}),
		);
		await collection.bulkWrite(writes, { ordered: true });
	}
	await collection.updateMany(
		{ key: { $nin: keys } },
		{ $set: { active: false } },
	);
	await db.collection(collections.pins).deleteMany({
		kind: "model",
		"ref.key": { $nin: keys },
	});
}

function modelDocument(
	model: ActiveModel,
	position: number,
	id: string,
): ModelDocument {
	return {
		_id: id,
		key: model.key ?? "",
		display_name: model.display_name,
		params: model.params,
		quant: model.quant,
		bits_per_weight: model.bits_per_weight,
		size_gb: model.size_gb,
		architecture: model.architecture,
		publisher: model.publisher ?? null,
		format: model.format,
		max_context_length: model.max_context_length,
		params_number: model.params_number,
		active: true,
		position,
	};
}

function toModel(document: ModelDocument, scope: ModelScope): ActiveModel {
	const model: Record<string, unknown> = {};
	for (const field of modelFields) {
		model[field] = document[field] ?? null;
	}
	if (typeof document.size_gb === "number") {
		model.size_gb = document.size_gb;
	}
	if (scope !== "active") {
		model.active = document.active === true;
	}
	return model as ActiveModel;
}
