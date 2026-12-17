/**
 * One console event. Kept events are stored in the `events` collection.
 * Live events use the same shape on the server-sent stream and are not stored.
 */

export const eventLevels = [
	"info",
	"warn",
	"error",
	"debug",
	"running",
] as const;

export type EventLevel = (typeof eventLevels)[number];

export const eventSources = ["process", "backend", "frontend"] as const;

export type EventSource = (typeof eventSources)[number];

export const eventKinds = [
	"text",
	"markdown",
	"json",
	"think",
	"status",
] as const;

export type EventKind = (typeof eventKinds)[number];

export const clearSections = ["info", "errors", "all"] as const;

export type ClearSection = (typeof clearSections)[number];

/** Stored row. `dismissed` hides it from the console and leaves the row in place. */
export interface EventDocument {
	_id: string;
	jobId: string | null;
	time: string;
	level: EventLevel;
	source: EventSource;
	kind: EventKind;
	summary: string;
	body: string | null;
	stack: string | null;
	dismissed: boolean;
}

/** Event handed to open console connections. `keep` decides the database write. */
export interface FeedEvent {
	id: string;
	jobId: string | null;
	time: string;
	level: EventLevel;
	source: EventSource;
	kind: EventKind;
	summary: string;
	body: string | null;
	stack: string | null;
	keep: boolean;
}

/** One server-sent frame. A long body is left in the database until the row is opened. */
export interface FeedFrame {
	id: string;
	jobId: string | null;
	time: string;
	level: EventLevel;
	source: EventSource;
	kind: EventKind;
	summary: string;
	body: string | null;
	stack: string | null;
	bodyOmitted: boolean;
}
