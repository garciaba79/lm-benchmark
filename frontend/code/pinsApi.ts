/**
 * Pin HTTP calls. The hook owns when a pin is saved or removed.
 */

import type { PinDocument, PinKind, PinRef } from "shared/types";

export class PinsRequestError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export const loadPins = async (kind: PinKind): Promise<PinDocument[]> => {
	const response = await fetch(`/api/pins?kind=${encodeURIComponent(kind)}`);
	return readPins(response);
};

export const putPin = async (input: {
	kind: PinKind;
	ref: PinRef;
	scroll?: number | null;
}): Promise<PinDocument[]> => {
	const response = await fetch("/api/pins", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(input),
	});
	return readPins(response);
};

export const deletePin = async (refKey: string): Promise<PinDocument[]> => {
	const response = await fetch(
		`/api/pins?refKey=${encodeURIComponent(refKey)}`,
		{ method: "DELETE" },
	);
	return readPins(response);
};

export const clearPins = async (kind: PinKind): Promise<PinDocument[]> => {
	const response = await fetch(`/api/pins?kind=${encodeURIComponent(kind)}`, {
		method: "DELETE",
	});
	return readPins(response);
};

export const savePinScroll = async (
	refKey: string,
	scroll: number | null,
): Promise<PinDocument[]> => {
	const response = await fetch("/api/pins", {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ refKey, scroll }),
	});
	return readPins(response);
};

const readPins = async (response: Response): Promise<PinDocument[]> => {
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok || !Array.isArray(body)) {
		throw new PinsRequestError(
			errorMessage(body) || "Pins are unavailable.",
			response.status,
		);
	}
	const pins: PinDocument[] = [];
	for (const item of body) {
		if (isPin(item)) {
			pins.push(item);
		}
	}
	return pins;
};

const errorMessage = (body: unknown): string => {
	if (!body || typeof body !== "object" || !("error" in body)) {
		return "";
	}
	const error = (body as { error?: unknown }).error;
	if (typeof error === "string") {
		return error;
	}
	return "";
};

const isPin = (value: unknown): value is PinDocument => {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return false;
	}
	const pin = value as Partial<PinDocument>;
	if (typeof pin._id !== "string" || typeof pin.refKey !== "string") {
		return false;
	}
	if (typeof pin.kind !== "string" || typeof pin.order !== "number") {
		return false;
	}
	if (!pin.ref || typeof pin.ref !== "object") {
		return false;
	}
	if (pin.scroll !== null && typeof pin.scroll !== "number") {
		return false;
	}
	return typeof pin.created === "string";
};
