/**
 * Model profile fields stored on a document.
 * The total is an integer count. The old billions guess is not stored.
 */

import { extractParamsNumber } from "./extractParamsNumber.js";

export function profileWithParamsNumber(
	row: Record<string, unknown>,
): Record<string, unknown> {
	const next = { ...row };
	delete next.paramEstimate;
	next.params_number = extractParamsNumber(
		typeof next.display_name === "string" ? next.display_name : null,
		typeof next.params === "string" ? next.params : null,
	);
	return next;
}

export function profilesWithParamsNumber(list: readonly unknown[]): unknown[] {
	return list.map((item) => {
		if (!item || typeof item !== "object" || Array.isArray(item)) {
			return item;
		}
		return profileWithParamsNumber(item as Record<string, unknown>);
	});
}
