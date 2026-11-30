// Half-even so a value of x.5 rounds to the even integer. Stats lines, durations, and context percent share this.
export function pythonRound(value: number): number {
	if (!Number.isFinite(value)) {
		return 0;
	}
	const negative = value < 0;
	const absolute = Math.abs(value);
	const floor = Math.floor(absolute);
	const fraction = absolute - floor;
	let rounded = floor;
	if (fraction > 0.5) {
		rounded = floor + 1;
	} else if (fraction === 0.5 && floor % 2 !== 0) {
		rounded = floor + 1;
	}
	return negative ? -rounded : rounded;
}

export function pythonFixed0(value: number): string {
	return String(pythonRound(value));
}

export function round1(value: number): number {
	return pythonRound(value * 10) / 10;
}

export function isoTimestamp(date = new Date()): string {
	return date.toISOString();
}

export function contextLengthFrom(value: unknown): number | null {
	if (typeof value === "boolean" || value === null || value === undefined) {
		return null;
	}
	if (typeof value === "number" && value > 0) {
		return Math.trunc(value);
	}
	if (typeof value === "string") {
		const text = value.trim().replaceAll(",", "");
		if (/^\d+$/.test(text)) {
			const number = Number(text);
			return number > 0 ? number : null;
		}
	}
	return null;
}

export function resolveContextLength(
	loaded: unknown,
	configured: unknown,
	fallback: number,
): number {
	return contextLengthFrom(loaded) ?? contextLengthFrom(configured) ?? fallback;
}

export function formatContext(contextLength: unknown): string {
	if (typeof contextLength !== "number" || !contextLength) {
		return "unknown";
	}
	if (contextLength >= 1024 && contextLength % 1024 === 0) {
		return `${Math.floor(contextLength / 1024)}K`;
	}
	return String(contextLength);
}

export function formatDuration(seconds: number | null | undefined): string {
	if (seconds === null || seconds === undefined || seconds < 0) {
		return "0 s";
	}
	const total = pythonRound(seconds);
	if (total < 60) {
		return `${total} s`;
	}
	const minutes = Math.floor(total / 60);
	const secs = total % 60;
	if (minutes < 60) {
		return `${minutes}:${String(secs).padStart(2, "0")} minutes`;
	}
	const hours = Math.floor(minutes / 60);
	const mins = minutes % 60;
	return `${hours}:${String(mins).padStart(2, "0")} hours`;
}
