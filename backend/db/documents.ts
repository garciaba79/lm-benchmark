/**
 * Shared document helpers for the MongoDB storage implementations.
 *
 * Scenario definitions still live in scenarios/ until step 5. Result files
 * are read only when the database has no document for that record yet.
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

export function resultsDirectory(directory: string): string | null {
	const resolved = path.resolve(directory);
	const relative = path.relative(config.paths.resultsDir, resolved);
	if (!relative || isOutside(relative)) {
		return null;
	}
	return resolved;
}

function isOutside(relative: string): boolean {
	return (
		relative === ".." ||
		relative.startsWith(`..${path.sep}`) ||
		path.isAbsolute(relative)
	);
}
