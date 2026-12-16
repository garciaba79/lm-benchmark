/**
 * Pin routes for the shared bar.
 * A successful write returns the pins for that kind, in order.
 */

import type { Context, Hono } from "hono";
import { type PinKind, type PinRef, pinKinds } from "../../shared/types/pin.js";
import {
	clearPins,
	deletePin,
	listPins,
	putPin,
	savePinScroll,
} from "../db/pins.js";
import { messages } from "../services/messages.js";

export function registerPinRoutes(app: Hono): void {
	app.get("/api/pins", async (c) => {
		const kind = readKind(c.req.query("kind"));
		if (!kind) {
			return c.json({ error: messages.pins.invalid }, 400);
		}
		try {
			return c.json(await listPins(kind));
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.put("/api/pins", async (c) => {
		const parsed = await readPut(c);
		if (!parsed) {
			return c.json({ error: messages.pins.invalid }, 400);
		}
		try {
			const pins = await putPin(parsed.kind, parsed.ref, parsed.scroll);
			return c.json(pins);
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.patch("/api/pins", async (c) => {
		const parsed = await readScrollPatch(c);
		if (!parsed) {
			return c.json({ error: messages.pins.invalid }, 400);
		}
		try {
			const pins = await savePinScroll(parsed.refKey, parsed.scroll);
			if (!pins) {
				return c.json({ error: messages.pins.missing }, 404);
			}
			return c.json(pins);
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.delete("/api/pins", async (c) => {
		const refKey = c.req.query("refKey");
		const kindQuery = c.req.query("kind");
		if (refKey && kindQuery) {
			return c.json({ error: messages.pins.invalid }, 400);
		}
		try {
			if (refKey) {
				if (!refKey.trim()) {
					return c.json({ error: messages.pins.invalid }, 400);
				}
				const pins = await deletePin(refKey);
				if (!pins) {
					return c.json({ error: messages.pins.missing }, 404);
				}
				return c.json(pins);
			}
			const kind = readKind(kindQuery);
			if (!kind) {
				return c.json({ error: messages.pins.invalid }, 400);
			}
			return c.json(await clearPins(kind));
		} catch (error) {
			return unavailable(c, error);
		}
	});
}

async function readPut(
	c: Context,
): Promise<{ kind: PinKind; ref: PinRef; scroll?: number | null } | null> {
	const body = await readJson(c);
	if (!body) {
		return null;
	}
	const kind = readKind(typeof body.kind === "string" ? body.kind : undefined);
	if (!kind) {
		return null;
	}
	const ref = readRef(kind, body.ref);
	if (!ref) {
		return null;
	}
	const scroll = readOptionalScroll(body);
	if (scroll === "invalid") {
		return null;
	}
	return { kind, ref, scroll };
}

async function readScrollPatch(
	c: Context,
): Promise<{ refKey: string; scroll: number | null } | null> {
	const body = await readJson(c);
	if (!body || typeof body.refKey !== "string" || !body.refKey.trim()) {
		return null;
	}
	if (!("scroll" in body)) {
		return null;
	}
	const scroll = readScroll(body.scroll);
	if (scroll === "invalid" || scroll === undefined) {
		return null;
	}
	return { refKey: body.refKey, scroll };
}

async function readJson(c: Context): Promise<Record<string, unknown> | null> {
	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return null;
	}
	if (!body || typeof body !== "object" || Array.isArray(body)) {
		return null;
	}
	return body as Record<string, unknown>;
}

function readKind(value: string | undefined): PinKind | null {
	if (!value) {
		return null;
	}
	if ((pinKinds as readonly string[]).includes(value)) {
		return value as PinKind;
	}
	return null;
}

function readRef(kind: PinKind, value: unknown): PinRef | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return null;
	}
	const body = value as Record<string, unknown>;
	if (kind === "model") {
		const key = readText(body.key);
		if (!key) {
			return null;
		}
		return { key };
	}
	if (kind === "scenario") {
		const scenario = readText(body.scenario);
		if (!scenario) {
			return null;
		}
		return { scenario };
	}
	if (kind === "result") {
		const scenario = readText(body.scenario);
		const key = readText(body.key);
		if (!scenario || !key) {
			return null;
		}
		return { scenario, key };
	}
	const scenario = readText(body.scenario);
	const provider = readText(body.provider);
	const model = readText(body.model);
	if (!scenario || !provider || !model) {
		return null;
	}
	return { scenario, provider, model };
}

function readOptionalScroll(
	body: Record<string, unknown>,
): number | null | undefined | "invalid" {
	if (!("scroll" in body)) {
		return undefined;
	}
	return readScroll(body.scroll);
}

function readScroll(value: unknown): number | null | undefined | "invalid" {
	if (value === undefined) {
		return undefined;
	}
	if (value === null) {
		return null;
	}
	if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
		return "invalid";
	}
	return value;
}

function readText(value: unknown): string | null {
	if (typeof value !== "string") {
		return null;
	}
	const trimmed = value.trim();
	if (!trimmed) {
		return null;
	}
	return trimmed;
}

function unavailable(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.pins.unavailable }, 503);
}
