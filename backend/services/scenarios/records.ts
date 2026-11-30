import type { TestFields } from "./types.js";

type LooseRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is LooseRecord {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

export function activeModelKeys(data: unknown): string[] {
	const keys: string[] = [];
	for (const record of keyedRecords(data, "key")) {
		const key = record.key;
		if (typeof key === "string" && key) {
			keys.push(key);
		}
	}
	return keys;
}

export function savedModes(data: unknown): Map<string, string> {
	const modes = new Map<string, string>();
	for (const record of keyedRecords(data, "scenario")) {
		const scenario = record.scenario;
		const mode = record.mode;
		if (typeof scenario !== "string" || !scenario) {
			continue;
		}
		if (typeof mode !== "string" || !mode) {
			continue;
		}
		modes.set(scenario, mode);
	}
	return modes;
}

export function testFields(data: unknown): TestFields | null {
	if (!isRecord(data)) {
		return null;
	}
	return {
		name: typeof data.name === "string" ? data.name : "",
		test: typeof data.test === "string" ? data.test : "",
		description: typeof data.description === "string" ? data.description : "",
	};
}

function keyedRecords(data: unknown, keyField: string): LooseRecord[] {
	const order: string[] = [];
	const byKey = new Map<string, LooseRecord>();
	for (const record of recordsAsList(data, keyField)) {
		const key = record[keyField];
		if (typeof key !== "string" || !key) {
			continue;
		}
		if (!byKey.has(key)) {
			order.push(key);
		}
		byKey.set(key, record);
	}
	return order.map((key) => byKey.get(key) as LooseRecord);
}

function recordsAsList(data: unknown, keyField: string): LooseRecord[] {
	if (Array.isArray(data)) {
		return data.filter(isRecord);
	}
	if (!isRecord(data)) {
		return [];
	}
	const values = Object.values(data);
	if (values.length === 0 || !values.every(isRecord)) {
		return [];
	}
	return Object.entries(data).map(([key, value]) => {
		const record = { ...(value as LooseRecord) };
		if (!(keyField in record)) {
			record[keyField] = key;
		}
		return record;
	});
}
