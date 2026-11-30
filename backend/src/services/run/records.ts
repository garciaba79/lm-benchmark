export type LooseRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is LooseRecord {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

export function keyedRecords(data: unknown, keyField = "key"): LooseRecord[] {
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

export function upsertRecord(
	records: unknown,
	record: LooseRecord,
	keyField = "key",
): LooseRecord[] {
	const key = record[keyField];
	if (typeof key !== "string" || !key) {
		return keyedRecords(records, keyField);
	}
	const updated: LooseRecord[] = [];
	let found = false;
	for (const existing of keyedRecords(records, keyField)) {
		if (existing[keyField] === key) {
			updated.push(record);
			found = true;
		} else {
			updated.push(existing);
		}
	}
	if (!found) {
		updated.push(record);
	}
	return updated;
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
