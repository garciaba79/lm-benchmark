/**
 * Console event routes.
 * GET reads kept rows. The stream pushes live events and kept rows from any process.
 * Clear marks rows. It does not delete them.
 */

import type { Context, Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { defaultConsoleSettings } from "../../shared/types/appSettings.js";
import type { EventDocument, FeedEvent } from "../../shared/types/event.js";
import {
	type ClearSection,
	clearSections,
	eventKinds,
	eventLevels,
	eventSources,
} from "../../shared/types/event.js";
import { type JobDocument, JobState } from "../../shared/types/job.js";
import {
	dismissEvents,
	findEvent,
	listEventsSince,
	listRecentEvents,
} from "../db/events.js";
import { findJob, runningJobDocument } from "../db/jobs.js";
import { ensureSettingsDocument } from "../db/settings/store.js";
import { messages } from "../services/messages.js";
import { publish, subscribe, toFrame } from "../services/process/feed.js";
import { findActive } from "../services/process/job.js";

const recentLimit = 200;
const maxSummary = 500;
const maxBody = 32000;

export function registerEventRoutes(app: Hono): void {
	app.get("/api/events", async (c) => {
		try {
			const limit = readLimit(c.req.query("limit"));
			const rows = await listRecentEvents(limit);
			return c.json(rows.map((row) => toFrameFromDocument(row)));
		} catch (error) {
			return storageFailure(c, error);
		}
	});
	app.get("/api/events/stream", (c) => {
		return streamSSE(c, async (stream) => {
			let closed = false;
			const sent = new Set<string>();
			let cursor = "";
			let chain = Promise.resolve();
			const write = (event: FeedEvent): void => {
				chain = chain
					.then(async () => {
						if (closed || sent.has(event.id)) {
							return;
						}
						sent.add(event.id);
						if (event.keep && event.time > cursor) {
							cursor = event.time;
						}
						await stream.writeSSE({
							id: event.id,
							data: JSON.stringify(toFrame(event)),
						});
					})
					.catch(() => {
						closed = true;
					});
			};
			const stop = subscribe(write);
			stream.onAbort(() => {
				closed = true;
				stop();
			});
			let lastJobKey = "";
			let lastJobId = "";
			try {
				const lastId = c.req.header("last-event-id");
				const prior = lastId ? await findEvent(lastId) : null;
				const rows = prior
					? await listEventsSince(prior.time, recentLimit)
					: await listRecentEvents(lastId ? 50 : recentLimit);
				const last = rows[rows.length - 1];
				if (last && last.time > cursor) {
					cursor = last.time;
				}
				if (!cursor) {
					cursor = new Date().toISOString();
				}
				for (const row of rows) {
					write(documentToFeed(row));
				}
				while (!closed) {
					await stream.sleep(await readLogCheckMs());
					if (closed) {
						continue;
					}
					const found = await listEventsSince(cursor, 100);
					for (const row of found) {
						write(documentToFeed(row));
					}
					const status = await readStoredJobStatus(lastJobId, lastJobKey);
					if (status.jobId) {
						lastJobId = status.jobId;
					}
					if (status.event) {
						lastJobKey = status.key;
						write(status.event);
					}
				}
			} finally {
				closed = true;
				stop();
			}
		});
	});
	app.get("/api/events/:id", async (c) => {
		try {
			const row = await findEvent(c.req.param("id"));
			if (!row || row.dismissed) {
				return c.json({ error: messages.events.notFound }, 404);
			}
			return c.json(toFrameFromDocument(row, true));
		} catch (error) {
			return storageFailure(c, error);
		}
	});
	app.post("/api/events", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		const parsed = parseClientEvent(body);
		if (!parsed) {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		const event = publish(parsed);
		return c.json(toFrame(event), 201);
	});
	app.post("/api/events/clear", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		const section = parseSection(body);
		if (!section) {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		try {
			await dismissEvents(section);
			return c.json({ ok: true });
		} catch (error) {
			return storageFailure(c, error);
		}
	});
}

function readLimit(value: string | undefined): number {
	const parsed = Number(value);
	if (!value || !Number.isInteger(parsed) || parsed < 1) {
		return recentLimit;
	}
	return Math.min(parsed, 400);
}

function documentToFeed(row: EventDocument): FeedEvent {
	return {
		id: row._id,
		jobId: row.jobId,
		time: row.time,
		level: row.level,
		source: row.source,
		kind: row.kind,
		summary: row.summary,
		body: row.body,
		stack: row.stack,
		keep: true,
	};
}

function toFrameFromDocument(row: EventDocument, full = false) {
	const frame = toFrame(documentToFeed(row));
	if (full) {
		return { ...frame, body: row.body, bodyOmitted: false };
	}
	return frame;
}

function parseSection(value: unknown): ClearSection | null {
	if (!isRecord(value) || typeof value.section !== "string") {
		return null;
	}
	return clearSections.includes(value.section as ClearSection)
		? (value.section as ClearSection)
		: null;
}

function parseClientEvent(value: unknown) {
	if (!isRecord(value)) {
		return null;
	}
	if (
		!eventLevels.includes(value.level as FeedEvent["level"]) ||
		!eventSources.includes(value.source as FeedEvent["source"]) ||
		!eventKinds.includes(value.kind as FeedEvent["kind"]) ||
		typeof value.summary !== "string"
	) {
		return null;
	}
	const summary = value.summary.trim().slice(0, maxSummary);
	if (!summary) {
		return null;
	}
	const id =
		typeof value.id === "string" && value.id.trim()
			? value.id.trim()
			: undefined;
	if (id && id.length > 80) {
		return null;
	}
	return {
		id,
		jobId: null,
		level: value.level as FeedEvent["level"],
		source: value.source as FeedEvent["source"],
		kind: value.kind as FeedEvent["kind"],
		summary,
		body: clip(value.body, maxBody),
		stack: clip(value.stack, maxBody),
		keep: value.keep !== false,
	};
}

function clip(value: unknown, max: number): string | null {
	if (typeof value !== "string") {
		return null;
	}
	const trimmed = value.trim();
	if (!trimmed) {
		return null;
	}
	return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

function storageFailure(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.events.storageUnavailable }, 503);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

async function readLogCheckMs(): Promise<number> {
	try {
		const settings = await ensureSettingsDocument();
		return settings.console.logCheckMs;
	} catch {
		return defaultConsoleSettings.logCheckMs;
	}
}

async function readStoredJobStatus(
	lastJobId: string,
	lastJobKey: string,
): Promise<{ jobId: string; key: string; event: FeedEvent | null }> {
	try {
		const running = await runningJobDocument();
		if (running) {
			if (findActive()?.id === running._id) {
				return { jobId: running._id, key: lastJobKey, event: null };
			}
			return statusFromJob(running, lastJobKey);
		}
		if (!lastJobId) {
			return { jobId: "", key: lastJobKey, event: null };
		}
		const finished = await findJob(lastJobId);
		if (!finished || finished.state === JobState.Running) {
			return { jobId: lastJobId, key: lastJobKey, event: null };
		}
		return statusFromJob(finished, lastJobKey);
	} catch {
		return { jobId: lastJobId, key: lastJobKey, event: null };
	}
}

function statusFromJob(
	job: JobDocument,
	lastJobKey: string,
): { jobId: string; key: string; event: FeedEvent | null } {
	const key = jobStatusKey(job);
	if (key === lastJobKey) {
		return { jobId: job._id, key, event: null };
	}
	const state = job.state;
	const body = JSON.stringify({
		state,
		model: job.progress?.model ?? null,
		scenario: job.progress?.scenario ?? null,
		unit: job.progress?.unit ?? null,
		total: job.progress?.total ?? null,
		label: job.progress?.label ?? null,
		error: job.error,
		cancelReason: job.cancelReason,
	});
	return {
		jobId: job._id,
		key,
		event: {
			id: `status:${job._id}:${job.updated}`,
			jobId: job._id,
			time: job.updated,
			level: statusLevel(state),
			source: "process",
			kind: "status",
			summary: job.progress?.label || state,
			body,
			stack: null,
			keep: false,
		},
	};
}

function jobStatusKey(job: JobDocument): string {
	const progress = job.progress;
	return [
		job._id,
		job.state,
		job.updated,
		progress?.model ?? "",
		progress?.scenario ?? "",
		progress?.unit ?? "",
		progress?.total ?? "",
		progress?.label ?? "",
		job.error ?? "",
		job.cancelReason ?? "",
	].join("|");
}

function statusLevel(state: string): FeedEvent["level"] {
	if (state === "error") {
		return "error";
	}
	if (state === "cancelled") {
		return "warn";
	}
	return "info";
}
