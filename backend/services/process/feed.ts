/**
 * In-process fan-out for console events.
 * Every event is handed to listeners immediately.
 * An event with keep set is also batched into the events collection.
 */

import { randomUUID } from "node:crypto";
import type {
	EventDocument,
	FeedEvent,
	FeedFrame,
} from "../../../shared/types/event.js";
import { insertEvents } from "../../db/events.js";
import { errorText } from "../utils.js";

const flushDelayMs = 200;
const flushBatch = 40;
const inlineBodyLimit = 8000;

type Listener = (event: FeedEvent) => void;

const listeners = new Set<Listener>();
const pending: EventDocument[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

export type PublishInput = Omit<FeedEvent, "id" | "time"> & {
	id?: string;
	time?: string;
};

export function publish(input: PublishInput): FeedEvent {
	const event: FeedEvent = {
		id: input.id ?? randomUUID(),
		jobId: input.jobId,
		time: input.time ?? new Date().toISOString(),
		level: input.level,
		source: input.source,
		kind: input.kind,
		summary: input.summary,
		body: input.body,
		stack: input.stack,
		keep: input.keep,
	};
	for (const listener of listeners) {
		listener(event);
	}
	if (event.keep) {
		pending.push(toDocument(event));
		if (pending.length >= flushBatch) {
			void flushPending();
		} else {
			scheduleFlush();
		}
	}
	return event;
}

export function toFrame(event: FeedEvent): FeedFrame {
	const omit = (event.body?.length ?? 0) > inlineBodyLimit;
	return {
		id: event.id,
		jobId: event.jobId,
		time: event.time,
		level: event.level,
		source: event.source,
		kind: event.kind,
		summary: event.summary,
		body: omit ? null : event.body,
		stack: event.stack,
		bodyOmitted: omit,
	};
}

export function subscribe(listener: Listener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function scheduleFlush(): void {
	if (flushTimer !== null) {
		return;
	}
	flushTimer = setTimeout(() => {
		flushTimer = null;
		void flushPending();
	}, flushDelayMs);
}

async function flushPending(): Promise<void> {
	if (flushing) {
		scheduleFlush();
		return;
	}
	const batch = pending.splice(0, pending.length);
	if (batch.length === 0) {
		return;
	}
	flushing = true;
	try {
		await insertEvents(batch);
	} catch (error) {
		console.error(`Failed to store console events: ${errorText(error)}`);
	} finally {
		flushing = false;
		if (pending.length > 0) {
			scheduleFlush();
		}
	}
}

function toDocument(event: FeedEvent): EventDocument {
	return {
		_id: event.id,
		jobId: event.jobId,
		time: event.time,
		level: event.level,
		source: event.source,
		kind: event.kind,
		summary: event.summary,
		body: event.body,
		stack: event.stack,
		dismissed: false,
	};
}
