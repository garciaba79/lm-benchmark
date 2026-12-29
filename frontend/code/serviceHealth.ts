/**
 * Service warnings for the console. These rows stay in the browser.
 * A failed check does not write a log line. Recovery leaves the rows in place
 * and only drops a recovered down warning from the title bar.
 */

import type { Notification } from "../lib/notifications.ts";

export const lmStudioUrlKey = "lm-benchmark.lmStudio.url";

export const serviceNoteIds = {
	dataServer: "local:data-server",
	mongodbUnknown: "local:mongodb-unknown",
	mongodbDown: "local:mongodb-down",
	lmStudio: "local:lm-studio",
} as const;

export const messengerNotes = {
	off: "Messenger is not running.",
	jobs: "Actions need the messenger service.",
	on: "Messenger is now running",
	source: "messenger",
} as const;

export const isMessengerOffNotification = (note: Notification): boolean => {
	return (
		note.title === messengerNotes.off || note.title === messengerNotes.jobs
	);
};

export const messengerNoteRank = (title: string): number => {
	if (title === messengerNotes.off) {
		return 7;
	}
	if (title === messengerNotes.jobs) {
		return 5;
	}
	return 0;
};

export const lockedMessengerIds = (notes: Notification[]): string[] => {
	const ids: string[] = [];
	const off = notes.find((note) => note.title === messengerNotes.off);
	const jobs = notes.find((note) => note.title === messengerNotes.jobs);
	if (off) {
		ids.push(off.id);
	}
	if (jobs) {
		ids.push(jobs.id);
	}
	return ids;
};

const titles: Record<string, string> = {
	[serviceNoteIds.dataServer]: "The data server is not running.",
	[serviceNoteIds.mongodbUnknown]: "MongoDB connection is unknown.",
	[serviceNoteIds.mongodbDown]: "MongoDB is not running.",
	[serviceNoteIds.lmStudio]: "LM Studio is not running.",
};

const ranks: Record<string, number> = {
	[serviceNoteIds.dataServer]: 10,
	[serviceNoteIds.mongodbUnknown]: 8,
	[serviceNoteIds.mongodbDown]: 8,
	[serviceNoteIds.lmStudio]: 6,
};

export type LmStudioCheck = "ok" | "down" | "skip";

export type ServiceReport = {
	api: "ok" | "down";
	mongodb: "ok" | "down" | "unknown";
	lmStudio: LmStudioCheck;
};

export type HealthTone = "ready" | "warn" | "error";

export const isLocalNotification = (id: string): boolean =>
	id.startsWith("local:");

export const isServiceDownNotification = (note: Notification): boolean => {
	if (note.source === "health") {
		return true;
	}
	return isLocalNotification(note.id);
};

export const titleBarNotification = (
	notes: Notification[],
	report: ServiceReport,
	checked: boolean,
	messengerOn = true,
): Notification | null => {
	let chosen: Notification | null = null;
	for (const note of notes) {
		if (note.seen) {
			continue;
		}
		if (messengerOn && isMessengerOffNotification(note)) {
			continue;
		}
		if (checked && serviceNoteResolved(note, report)) {
			continue;
		}
		if (!chosen || isHigherTitleBarNote(note, chosen)) {
			chosen = note;
		}
	}
	return chosen;
};

export const routeNeedsLmStudio = (
	pathname: string,
	provider: string,
): boolean => {
	if (pathname === "/update-models" || pathname.startsWith("/benchmark")) {
		return true;
	}
	if (pathname === "/inference-settings") {
		return true;
	}
	if (pathname === "/evaluate") {
		return provider === "lm_studio";
	}
	return false;
};

export const dataServicesReady = (report: ServiceReport): boolean => {
	return report.api === "ok" && report.mongodb === "ok";
};

export const requiredServicesReady = (
	report: ServiceReport,
	needsLmStudio: boolean,
): boolean => {
	if (!dataServicesReady(report)) {
		return false;
	}
	if (!needsLmStudio) {
		return true;
	}
	return report.lmStudio === "ok";
};

export const healthTone = (
	report: ServiceReport,
	checked: boolean,
): HealthTone => {
	if (!checked) {
		return "ready";
	}
	if (report.api === "down") {
		return "error";
	}
	if (report.mongodb === "down" || report.mongodb === "unknown") {
		return "error";
	}
	if (report.lmStudio === "down") {
		return "warn";
	}
	return "ready";
};

export const applyServiceReport = (
	current: Notification[],
	report: ServiceReport,
	now: string,
): Notification[] => {
	let next = current;
	if (report.api === "down") {
		next = addNote(next, serviceNoteIds.dataServer, now);
	}
	if (report.mongodb === "unknown") {
		const created = report.api === "down" ? after(now) : now;
		next = addNote(next, serviceNoteIds.mongodbUnknown, created);
	}
	if (report.mongodb === "down") {
		next = addNote(next, serviceNoteIds.mongodbDown, now);
	}
	if (report.lmStudio === "down") {
		next = addNote(next, serviceNoteIds.lmStudio, now);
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

const serviceNoteResolved = (
	note: Notification,
	report: ServiceReport,
): boolean => {
	if (!isServiceDownNotification(note)) {
		return false;
	}
	if (note.id === serviceNoteIds.dataServer) {
		return report.api === "ok";
	}
	if (note.id === serviceNoteIds.mongodbUnknown) {
		return report.mongodb !== "unknown";
	}
	if (note.id === serviceNoteIds.mongodbDown) {
		return report.mongodb !== "down";
	}
	if (note.id === serviceNoteIds.lmStudio) {
		return report.lmStudio === "ok";
	}
	return false;
};

const after = (iso: string): string => {
	const ms = Date.parse(iso);
	if (Number.isNaN(ms)) {
		return iso;
	}
	return new Date(ms + 1).toISOString();
};

const addNote = (
	current: Notification[],
	id: string,
	now: string,
): Notification[] => {
	const existing = current.find((item) => item.id === id);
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
		rank: ranks[id] ?? 0,
	};
	return [note, ...current];
};

const isHigherTitleBarNote = (
	note: Notification,
	current: Notification,
): boolean => {
	if (note.rank !== current.rank) {
		return note.rank > current.rank;
	}
	if (note.created !== current.created) {
		return note.created > current.created;
	}
	return note.id > current.id;
};
