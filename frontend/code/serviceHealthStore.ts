/**
 * One health poll for the shell and the pages.
 * The feed stays closed until the API and MongoDB are both up.
 */

import type { Notification } from "../lib/notifications.ts";
import { readMessengerSnapshot, subscribeMessenger } from "./messengerStore.ts";
import {
	applyServiceReport,
	isLocalNotification,
	markServiceSeen,
	type ServiceReport,
} from "./serviceHealth.ts";

const probeMs = 2_000;

export type HealthSnapshot = {
	checked: boolean;
	report: ServiceReport;
	notes: Notification[];
	evaluateProvider: string;
};

const emptyReport = (): ServiceReport => ({
	api: "down",
	mongodb: "unknown",
	lmStudio: "skip",
});

let started = false;
let timer: number | null = null;
let askLmStudio = false;
let lmStudioUrl = "";
let evaluateProvider = "";
let snapshot: HealthSnapshot = {
	checked: false,
	report: emptyReport(),
	notes: [],
	evaluateProvider: "",
};
let checkId = 0;
const listeners = new Set<(next: HealthSnapshot) => void>();

export const readHealthSnapshot = (): HealthSnapshot => snapshot;

export const readEvaluateProvider = (): string => evaluateProvider;

export const subscribeHealth = (
	listener: (next: HealthSnapshot) => void,
): (() => void) => {
	listeners.add(listener);
	startHealthWatch();
	return () => {
		listeners.delete(listener);
	};
};

export const configureHealth = (next: {
	askLmStudio: boolean;
	lmStudioUrl: string;
}): void => {
	const changed =
		askLmStudio !== next.askLmStudio || lmStudioUrl !== next.lmStudioUrl;
	askLmStudio = next.askLmStudio;
	lmStudioUrl = next.lmStudioUrl;
	startHealthWatch();
	if (changed) {
		void runCheck();
	}
};

export const setEvaluateProvider = (provider: string): void => {
	if (evaluateProvider === provider) {
		return;
	}
	evaluateProvider = provider;
	publish({
		...snapshot,
		evaluateProvider,
	});
};

export const markHealthSeen = (ids?: string[]): void => {
	publish({
		...snapshot,
		notes: markServiceSeen(snapshot.notes, ids),
	});
};

export const removeHealthNote = (id: string): void => {
	if (!isLocalNotification(id)) {
		return;
	}
	publish({
		...snapshot,
		notes: snapshot.notes.filter((item) => item.id !== id),
	});
};

export const clearHealthNotes = (): void => {
	publish({
		...snapshot,
		notes: [],
	});
};

const startHealthWatch = (): void => {
	if (started) {
		return;
	}
	started = true;
	subscribeMessenger(() => {
		syncTimer();
		if (readMessengerSnapshot().on) {
			void runCheck();
		}
	});
	syncTimer();
	if (readMessengerSnapshot().on) {
		void runCheck();
	}
};

const syncTimer = (): void => {
	if (timer !== null) {
		window.clearInterval(timer);
		timer = null;
	}
	if (!readMessengerSnapshot().on) {
		return;
	}
	const ms = readMessengerSnapshot().healthSeconds * 1000;
	timer = window.setInterval(() => {
		void runCheck();
	}, ms);
};

const runCheck = async (): Promise<void> => {
	if (!readMessengerSnapshot().on) {
		return;
	}
	const id = checkId + 1;
	checkId = id;
	const report = await readReport(askLmStudio, lmStudioUrl);
	if (id !== checkId) {
		return;
	}
	publish({
		checked: true,
		report,
		notes: applyServiceReport(snapshot.notes, report, new Date().toISOString()),
		evaluateProvider,
	});
};

const publish = (next: HealthSnapshot): void => {
	snapshot = next;
	for (const listener of listeners) {
		listener(snapshot);
	}
};

const readReport = async (
	askStudio: boolean,
	studioUrl: string,
): Promise<ServiceReport> => {
	const path = askStudio ? "/api/health?lmstudio=1" : "/api/health";
	try {
		const response = await fetch(path);
		if (!response.ok) {
			throw new Error("down");
		}
		const body: unknown = await response.json();
		return reportFromBody(body, askStudio);
	} catch {
		const lmStudio = askStudio ? await probeLmStudio(studioUrl) : "skip";
		return { api: "down", mongodb: "unknown", lmStudio };
	}
};

const reportFromBody = (body: unknown, askStudio: boolean): ServiceReport => {
	const record =
		body && typeof body === "object" ? (body as Record<string, unknown>) : {};
	const mongodb = record.mongodb === "down" ? "down" : "ok";
	if (!askStudio) {
		return { api: "ok", mongodb, lmStudio: "skip" };
	}
	return {
		api: "ok",
		mongodb,
		lmStudio: record.lmstudio === "ok" ? "ok" : "down",
	};
};

const probeLmStudio = async (url: string): Promise<"ok" | "down"> => {
	const base = url.trim().replace(/\/$/, "");
	if (!base) {
		return "down";
	}
	const controller = new AbortController();
	const timerId = window.setTimeout(() => {
		controller.abort();
	}, probeMs);
	try {
		const response = await fetch(`${base}/api/v1/models`, {
			signal: controller.signal,
		});
		if (response.ok) {
			return "ok";
		}
		return "down";
	} catch {
		return "down";
	} finally {
		window.clearTimeout(timerId);
	}
};
