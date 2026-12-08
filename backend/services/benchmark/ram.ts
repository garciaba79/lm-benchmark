import os from "node:os";
import { requireSettings } from "../settings/runtime.js";
import { isoTimestamp } from "./format.js";
import type { LooseRecord } from "./records.js";

export function ramUsedGb(): number | null {
	try {
		const used = os.totalmem() - os.freemem();
		if (!Number.isFinite(used) || used < 0) {
			return null;
		}
		return used / 1024 ** 3;
	} catch {
		return null;
	}
}

export function spilledToRam(
	baseRamGb: number | null,
	currentRamGb: number | null,
): boolean {
	if (baseRamGb === null || currentRamGb === null) {
		return false;
	}
	const increase = currentRamGb - baseRamGb;
	const benchmark = requireSettings().document.benchmark;
	const threshold =
		benchmark.installedRamGb * (benchmark.ramSpillThresholdPercent / 100);
	return increase >= threshold;
}

export function hardwareRecord(baseRamGb: number | null): LooseRecord {
	const benchmark = requireSettings().document.benchmark;
	return {
		installed_ram_gb: benchmark.installedRamGb,
		installed_vram_gb: benchmark.installedVramGb,
		ram_spill_threshold_percent: benchmark.ramSpillThresholdPercent,
		base_ram_gb: baseRamGb,
		collected_at: isoTimestamp(),
	};
}

export function nextPeak(
	peakRamGb: number | null,
	currentRamGb: number | null,
): number | null {
	if (!currentRamGb) {
		return peakRamGb;
	}
	if (peakRamGb === null || currentRamGb > peakRamGb) {
		return currentRamGb;
	}
	return peakRamGb;
}
