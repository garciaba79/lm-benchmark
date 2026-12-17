/**
 * Kept console events. Live events never reach this file.
 * A dismissed row stays stored and is left out of console reads.
 */

import type {
	ClearSection,
	EventDocument,
	EventLevel,
} from "../../shared/types/event.js";
import { getDb } from "./connection.js";
import { collections } from "./setup-indexes.js";

const infoLevels: EventLevel[] = ["info", "debug", "running"];
const errorLevels: EventLevel[] = ["warn", "error"];

export async function insertEvents(events: EventDocument[]): Promise<void> {
	if (events.length === 0) {
		return;
	}
	const db = await getDb();
	await db.collection<EventDocument>(collections.events).insertMany(events, {
		ordered: false,
	});
}

export async function listRecentEvents(
	limit: number,
): Promise<EventDocument[]> {
	const db = await getDb();
	const rows = await db
		.collection<EventDocument>(collections.events)
		.find({ dismissed: { $ne: true } })
		.sort({ time: -1, _id: -1 })
		.limit(limit)
		.toArray();
	rows.reverse();
	return rows;
}

export async function listEventsSince(
	time: string,
	limit: number,
): Promise<EventDocument[]> {
	const db = await getDb();
	return db
		.collection<EventDocument>(collections.events)
		.find({ dismissed: { $ne: true }, time: { $gte: time } })
		.sort({ time: 1, _id: 1 })
		.limit(limit)
		.toArray();
}

export async function findEvent(id: string): Promise<EventDocument | null> {
	const db = await getDb();
	return db.collection<EventDocument>(collections.events).findOne({ _id: id });
}

export async function dismissEvents(section: ClearSection): Promise<void> {
	const filter: Record<string, unknown> = { dismissed: { $ne: true } };
	if (section === "info") {
		filter.level = { $in: infoLevels };
	} else if (section === "errors") {
		filter.level = { $in: errorLevels };
	}
	const db = await getDb();
	await db
		.collection<EventDocument>(collections.events)
		.updateMany(filter, { $set: { dismissed: true } });
}
