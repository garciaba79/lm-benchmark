/**
 * Process health. The shell asks before it opens the event stream.
 * A down dependency is reported in the body. The process itself still returns 200.
 */

import type { Hono } from "hono";
import { getDb } from "../db/connection.js";
import { ensureSettingsDocument } from "../db/settings/store.js";

const checkMs = 2000;

type ServiceState = "ok" | "down" | "unknown";

export type HealthBody = {
	api: "ok";
	mongodb: "ok" | "down";
	lmstudio?: ServiceState;
};

export function registerHealthRoutes(app: Hono): void {
	app.get("/api/health", async (c) => {
		const askLmStudio = c.req.query("lmstudio") === "1";
		const body = await readHealth(askLmStudio);
		return c.json(body);
	});
}

async function readHealth(askLmStudio: boolean): Promise<HealthBody> {
	const mongodb = await pingMongo();
	if (!askLmStudio) {
		return { api: "ok", mongodb };
	}
	if (mongodb !== "ok") {
		return { api: "ok", mongodb, lmstudio: "unknown" };
	}
	const lmstudio = await checkLmStudio();
	return { api: "ok", mongodb, lmstudio };
}

async function pingMongo(): Promise<"ok" | "down"> {
	try {
		await withTimeout(
			getDb().then((db) => db.command({ ping: 1 })),
			checkMs,
		);
		return "ok";
	} catch {
		return "down";
	}
}

async function checkLmStudio(): Promise<ServiceState> {
	try {
		const settings = await ensureSettingsDocument();
		const base = settings.lmStudio.baseUrl.replace(/\/$/, "");
		return await probeLmStudio(`${base}/api/v1/models`);
	} catch {
		return "unknown";
	}
}

async function probeLmStudio(url: string): Promise<ServiceState> {
	const controller = new AbortController();
	const timer = setTimeout(() => {
		controller.abort();
	}, checkMs);
	try {
		const response = await fetch(url, { signal: controller.signal });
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
		clearTimeout(timer);
	}
}

const withTimeout = async <T>(work: Promise<T>, ms: number): Promise<T> => {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((_resolve, reject) => {
		timer = setTimeout(() => {
			reject(new Error("timeout"));
		}, ms);
	});
	try {
		return await Promise.race([work, timeout]);
	} finally {
		if (timer) {
			clearTimeout(timer);
		}
		void work.catch(() => undefined);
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
