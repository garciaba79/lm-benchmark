import type { DocumentId } from "./common.js";

export const pinKinds = ["result", "evaluation", "model", "scenario"] as const;

export type PinKind = (typeof pinKinds)[number];

/** At most this many pins of one kind. The server drops the oldest past this. */
export const pinLimit = 10;

export interface PinRef {
	scenario?: string;
	key?: string;
	provider?: string;
	model?: string;
}

/** One pin. The view supplies the label when it draws the chip. */
export interface PinDocument {
	_id: DocumentId;
	kind: PinKind;
	ref: PinRef;
	refKey: string;
	scroll: number | null;
	order: number;
	created: string;
}

/** Join the kind and the business keys. The field order is fixed. */
export function pinRefKey(kind: PinKind, ref: PinRef): string {
	const part = (value: string | undefined): string =>
		encodeURIComponent(value ?? "");
	if (kind === "model") {
		return `model|${part(ref.key)}`;
	}
	if (kind === "scenario") {
		return `scenario|${part(ref.scenario)}`;
	}
	if (kind === "result") {
		return `result|${part(ref.scenario)}|${part(ref.key)}`;
	}
	return `evaluation|${part(ref.scenario)}|${part(ref.provider)}|${part(ref.model)}`;
}
