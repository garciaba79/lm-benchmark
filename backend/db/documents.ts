/**
 * Shared document helpers for the MongoDB storage implementations.
 *
 * Question files stay in data/scenarios/. Result documents are read from
 * MongoDB. A missing document is missing.
 */

import path from "node:path";
import { config } from "../services/config.js";

export function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

export function parseJson(content: string): unknown {
	return JSON.parse(content) as unknown;
}

export function withoutInternal(
	document: Record<string, unknown>,
): Record<string, unknown> {
	const copy = { ...document };
	delete copy._id;
	return copy;
}

export function scenarioIdFrom(directory: string): string {
	const relative = path.relative(
		config.paths.resultsDir,
		path.resolve(directory),
	);
	if (relative && !isOutside(relative)) {
		return relative.split(path.sep).join("/");
	}
	return directory.replaceAll("\\", "/").trim();
}

function isOutside(relative: string): boolean {
	return (
		relative === ".." ||
		relative.startsWith(`..${path.sep}`) ||
		path.isAbsolute(relative)
	);
}
