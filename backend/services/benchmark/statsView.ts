import { round1 } from "./format.js";
import { isRecord, keyedRecords, type LooseRecord } from "./records.js";
import type { RamUpdate, ScenarioStatsFile } from "./types.js";

/** Drop root rows that name only scenarios marked for deletion. */
export function withoutMarkedScenarios(
	previousModels: unknown,
	marked: ReadonlySet<string>,
): unknown {
	if (!Array.isArray(previousModels) || marked.size === 0) {
		return previousModels;
	}
	const kept = [];
	for (const row of previousModels) {
		if (!isRecord(row) || !Array.isArray(row.scenarios)) {
			kept.push(row);
			continue;
		}
		const scenarios = row.scenarios.filter(
			(id) => typeof id !== "string" || !marked.has(id),
		);
		if (scenarios.length === 0) {
			continue;
		}
		if (scenarios.length === row.scenarios.length) {
			kept.push(row);
			continue;
		}
		kept.push({ ...row, scenarios });
	}
	return kept;
}

export function aggregateRootModels(
	previousModels: unknown,
	ramUpdates: ReadonlyMap<string, RamUpdate>,
	scenarioStats: readonly ScenarioStatsFile[],
): LooseRecord[] {
	const previous = keyedRecords(previousModels);
	const previousByKey = new Map(
		previous.map((record) => [keyOf(record), record]),
	);
	const grouped = new Map<string, LooseRecord[]>();
	const groupedOrder: string[] = [];
	for (const file of scenarioStats) {
		const stats = isRecord(file.stats) ? file.stats : {};
		const scenario =
			typeof stats.scenario === "string" && stats.scenario
				? stats.scenario
				: file.scenario;
		for (const record of keyedRecords(stats.models)) {
			if ("error" in record) {
				continue;
			}
			const key = keyOf(record);
			if (!key) {
				continue;
			}
			if (!grouped.has(key)) {
				grouped.set(key, []);
				groupedOrder.push(key);
			}
			grouped.get(key)?.push({ ...record, _scenario: scenario });
		}
	}

	const order = previous.map((record) => keyOf(record)).filter((key) => key);
	for (const key of groupedOrder) {
		if (!order.includes(key)) {
			order.push(key);
		}
	}

	const models: LooseRecord[] = [];
	for (const key of order) {
		const rows = grouped.get(key);
		const old = previousByKey.get(key);
		if (!rows || rows.length === 0) {
			if (old) {
				models.push(old);
			}
			continue;
		}
		models.push(rootModel(key, rows, old, ramUpdates.get(key)));
	}
	return models;
}

function rootModel(
	key: string,
	rows: readonly LooseRecord[],
	old: LooseRecord | undefined,
	ram: RamUpdate | undefined,
): LooseRecord {
	let totalSeconds = 0;
	let weighted = 0;
	let weight = 0;
	for (const row of rows) {
		const seconds =
			typeof row.total_seconds === "number" ? row.total_seconds : 0;
		totalSeconds += seconds;
		if (typeof row.avg_tps !== "number") {
			continue;
		}
		if (seconds > 0) {
			weighted += row.avg_tps * seconds;
			weight += seconds;
		} else {
			weighted += row.avg_tps;
			weight += 1;
		}
	}
	const scenarios: string[] = [];
	for (const row of rows) {
		const name = row._scenario;
		if (typeof name === "string" && name && !scenarios.includes(name)) {
			scenarios.push(name);
		}
	}
	const meta = rows[rows.length - 1] as LooseRecord;
	const peaks: number[] = [];
	for (const value of [
		old?.peak_ram_gb,
		ram?.peak_ram_gb,
		...rows.map((row) => row.peak_ram_gb),
	]) {
		if (typeof value === "number") {
			peaks.push(value);
		}
	}
	const usedRam =
		Boolean(old?.used_ram) ||
		Boolean(ram?.used_ram) ||
		rows.some((row) => Boolean(row.used_ram));
	return {
		key,
		display_name: meta.display_name || old?.display_name || null,
		params:
			meta.params !== undefined && meta.params !== null
				? meta.params
				: (old?.params ?? null),
		quant: meta.quant || old?.quant || null,
		size_gb:
			meta.size_gb !== undefined && meta.size_gb !== null
				? meta.size_gb
				: (old?.size_gb ?? null),
		avg_tps: weight ? weighted / weight : 0,
		total_seconds: totalSeconds,
		used_ram: usedRam,
		peak_ram_gb:
			peaks.length > 0
				? round1(Math.max(...peaks))
				: (old?.peak_ram_gb ?? null),
		scenarios,
	};
}

function keyOf(record: LooseRecord): string {
	return typeof record.key === "string" ? record.key : "";
}
