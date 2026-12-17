import { useEffect, useState } from "react";
import {
	applyServiceReport,
	isLocalNotification,
	lmStudioUrlKey,
	markServiceSeen,
	type ServiceReport,
} from "../code/serviceHealth.ts";
import type { Notification } from "../lib/notifications.ts";

const retryMs = 20_000;
const probeMs = 2_000;

export const useServiceHealth = (
	askLmStudio: boolean,
	lmStudioUrl: string,
): {
	apiUp: boolean;
	notes: Notification[];
	markSeen: (ids?: string[]) => void;
	remove: (id: string) => void;
	clear: () => void;
} => {
	const [apiUp, setApiUp] = useState(false);
	const [notes, setNotes] = useState<Notification[]>([]);

	useEffect(() => {
		let active = true;
		const run = (): void => {
			void readReport(askLmStudio, lmStudioUrl).then((report) => {
				if (!active) {
					return;
				}
				setApiUp(report.api === "ok");
				setNotes((current) =>
					applyServiceReport(current, report, new Date().toISOString()),
				);
			});
		};
		run();
		const timer = window.setInterval(run, retryMs);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, [askLmStudio, lmStudioUrl]);

	const markSeen = (ids?: string[]): void => {
		setNotes((current) => markServiceSeen(current, ids));
	};

	const remove = (id: string): void => {
		if (!isLocalNotification(id)) {
			return;
		}
		setNotes((current) => current.filter((item) => item.id !== id));
	};

	const clear = (): void => {
		setNotes([]);
	};

	return { apiUp, notes, markSeen, remove, clear };
};

const readReport = async (
	askLmStudio: boolean,
	lmStudioUrl: string,
): Promise<ServiceReport> => {
	const path = askLmStudio ? "/api/health?lmstudio=1" : "/api/health";
	try {
		const response = await fetch(path);
		if (!response.ok) {
			throw new Error("down");
		}
		const body: unknown = await response.json();
		return reportFromBody(body, askLmStudio);
	} catch {
		const lmStudio = askLmStudio ? await probeLmStudio(lmStudioUrl) : "skip";
		return { api: "down", mongodb: "unknown", lmStudio };
	}
};

const reportFromBody = (body: unknown, askLmStudio: boolean): ServiceReport => {
	const record =
		body && typeof body === "object" ? (body as Record<string, unknown>) : {};
	const mongodb = record.mongodb === "down" ? "down" : "ok";
	if (!askLmStudio) {
		return { api: "ok", mongodb, lmStudio: "skip" };
	}
	const lmStudio =
		record.lmstudio === "ok" ||
		record.lmstudio === "down" ||
		record.lmstudio === "unknown"
			? record.lmstudio
			: "unknown";
	return { api: "ok", mongodb, lmStudio };
};

const probeLmStudio = async (
	url: string,
): Promise<"ok" | "down" | "unknown"> => {
	const base = url.trim().replace(/\/$/, "");
	if (!base) {
		return "unknown";
	}
	const controller = new AbortController();
	const timer = window.setTimeout(() => {
		controller.abort();
	}, probeMs);
	try {
		const response = await fetch(`${base}/api/v1/models`, {
			signal: controller.signal,
		});
		if (response.ok) {
			return "ok";
		}
		return "unknown";
	} catch (error) {
		if (isRefused(error)) {
			return "down";
		}
		return "unknown";
	} finally {
		window.clearTimeout(timer);
	}
};

const isRefused = (error: unknown): boolean => {
	const seen = new Set<unknown>();
	let current: unknown = error;
	while (current && typeof current === "object" && !seen.has(current)) {
		seen.add(current);
		const code = (current as { code?: unknown }).code;
		if (code === "ECONNREFUSED") {
			return true;
		}
		current = (current as { cause?: unknown }).cause;
	}
	return false;
};

export const readSavedLmStudioUrl = (): string => {
	try {
		return localStorage.getItem(lmStudioUrlKey) ?? "";
	} catch {
		return "";
	}
};
