/**
 * Service warnings for the console. These rows stay in the browser.
 * A failed check does not write a log line.
 */

import type { Notification } from "../lib/notifications.ts";

export const lmStudioUrlKey = "lm-benchmark.lmStudio.url";

export const serviceNoteIds = {
	dataServer: "local:data-server",
	mongodbUnknown: "local:mongodb-unknown",
	mongodbDown: "local:mongodb-down",
	lmStudio: "local:lm-studio",
} as const;

const titles: Record<string, string> = {
	[serviceNoteIds.dataServer]: "The data server is not running.",
	[serviceNoteIds.mongodbUnknown]: "MongoDB connection is unknown.",
	[serviceNoteIds.mongodbDown]: "MongoDB is not running.",
	[serviceNoteIds.lmStudio]: "LM Studio is not running.",
};

export type LmStudioCheck = "ok" | "down" | "unknown" | "skip";

export type ServiceReport = {
	api: "ok" | "down";
	mongodb: "ok" | "down" | "unknown";
	lmStudio: LmStudioCheck;
};

export const isLocalNotification = (id: string): boolean =>
	id.startsWith("local:");

export const routeNeedsLmStudio = (
	pathname: string,
	provider: string,
): boolean => {
	if (pathname === "/update-models" || pathname.startsWith("/benchmark")) {
		return true;
	}
	if (pathname === "/inference") {
		return true;
	}
	if (pathname === "/evaluate") {
		return provider === "lm_studio";
	}
	return false;
};

export const applyServiceReport = (
	current: Notification[],
	report: ServiceReport,
	now: string,
): Notification[] => {
	let next = current;
	next = setNote(next, serviceNoteIds.dataServer, report.api === "down", now);
	next = setNote(
		next,
		serviceNoteIds.mongodbUnknown,
		report.mongodb === "unknown",
		now,
	);
	next = setNote(
		next,
		serviceNoteIds.mongodbDown,
		report.mongodb === "down",
		now,
	);
	if (report.lmStudio === "down") {
		next = setNote(next, serviceNoteIds.lmStudio, true, now);
	}
	if (report.lmStudio === "ok" || report.lmStudio === "skip") {
		next = setNote(next, serviceNoteIds.lmStudio, false, now);
	}
	return next;
};

export const markServiceSeen = (
	current: Notification[],
	ids?: string[],
): Notification[] => {
	const chosen = ids ? new Set(ids) : null;
	return current.map((item) => {
		if (item.seen) {
			return item;
		}
		if (chosen && !chosen.has(item.id)) {
			return item;
		}
		return { ...item, seen: true };
	});
};

const setNote = (
	current: Notification[],
	id: string,
	present: boolean,
	now: string,
): Notification[] => {
	const existing = current.find((item) => item.id === id);
	if (!present) {
		if (!existing) {
			return current;
		}
		return current.filter((item) => item.id !== id);
	}
	if (existing) {
		return current;
	}
	const title = titles[id] ?? "";
	const note: Notification = {
		id,
		created: now,
		level: "warn",
		title,
		source: "health",
		seen: false,
	};
	return [note, ...current];
};
