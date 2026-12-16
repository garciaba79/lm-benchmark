/**
 * Pins for the shared bar.
 * At most `pinLimit` documents of one kind. A new pin past that drops the oldest.
 * Pinning an existing refKey keeps that pin and can update scroll.
 */

import { MongoServerError } from "mongodb";
import {
	type PinDocument,
	type PinKind,
	type PinRef,
	pinLimit,
	pinRefKey,
} from "../../shared/types/pin.js";
import { getDb } from "./connection.js";
import { documentId } from "./documentId.js";
import { collections } from "./setup-indexes.js";

export async function listPins(kind: PinKind): Promise<PinDocument[]> {
	const pins = await collection();
	return pins.find({ kind }).sort({ order: 1, created: 1 }).toArray();
}

export async function putPin(
	kind: PinKind,
	ref: PinRef,
	scroll: number | null | undefined,
): Promise<PinDocument[]> {
	const pins = await collection();
	const refKey = pinRefKey(kind, ref);
	const existing = await pins.findOne({ refKey });
	if (existing) {
		if (scroll !== undefined) {
			await pins.updateOne({ refKey }, { $set: { scroll } });
		}
		return listPins(kind);
	}
	const latest = await pins.find({ kind }).sort({ order: -1 }).limit(1).next();
	const order = (latest?.order ?? 0) + 1;
	const document: PinDocument = {
		_id: documentId(),
		kind,
		ref,
		refKey,
		scroll: scroll ?? null,
		order,
		created: new Date().toISOString(),
	};
	try {
		await pins.insertOne(document);
	} catch (error) {
		if (!isDuplicateKey(error)) {
			throw error;
		}
		if (scroll !== undefined) {
			await pins.updateOne({ refKey }, { $set: { scroll } });
		}
		return listPins(kind);
	}
	await dropOldest(kind);
	return listPins(kind);
}

export async function deletePin(refKey: string): Promise<PinDocument[] | null> {
	const pins = await collection();
	const existing = await pins.findOne({ refKey });
	if (!existing) {
		return null;
	}
	await pins.deleteOne({ refKey });
	return listPins(existing.kind);
}

export async function clearPins(kind: PinKind): Promise<PinDocument[]> {
	const pins = await collection();
	await pins.deleteMany({ kind });
	return [];
}

export async function savePinScroll(
	refKey: string,
	scroll: number | null,
): Promise<PinDocument[] | null> {
	const pins = await collection();
	const existing = await pins.findOne({ refKey });
	if (!existing) {
		return null;
	}
	await pins.updateOne({ refKey }, { $set: { scroll } });
	return listPins(existing.kind);
}

async function dropOldest(kind: PinKind): Promise<void> {
	const pins = await collection();
	const count = await pins.countDocuments({ kind });
	const extra = count - pinLimit;
	if (extra <= 0) {
		return;
	}
	const oldest = await pins
		.find({ kind })
		.sort({ order: 1, created: 1 })
		.limit(extra)
		.toArray();
	const ids = oldest.map((pin) => pin._id);
	if (ids.length === 0) {
		return;
	}
	await pins.deleteMany({ _id: { $in: ids } });
}

async function collection() {
	const db = await getDb();
	return db.collection<PinDocument>(collections.pins);
}

function isDuplicateKey(error: unknown): boolean {
	return error instanceof MongoServerError && error.code === 11000;
}
