/**
 * Total parameter count from a display name, then the params label.
 * A2B, A3B, and A4B are active markers, not totals.
 * An expert pattern such as 64x1.4B is used only when no plain size exists.
 * The result is an integer count, or null when nothing parses.
 */

interface SizeCandidate {
	value: number;
	index: number;
}

export function extractParamsNumber(
	displayName: string | null,
	paramsLabel?: string | null,
): number | null {
	const fromName = extractFromText(displayName ?? "");
	if (fromName !== null) {
		return fromName;
	}
	if (paramsLabel) {
		return extractFromText(paramsLabel);
	}
	return null;
}

function extractFromText(text: string): number | null {
	if (!text) {
		return null;
	}
	const candidates = findSizeCandidates(text);
	if (candidates.length === 0) {
		return null;
	}
	candidates.sort((left, right) => {
		if (right.value !== left.value) {
			return right.value - left.value;
		}
		return left.index - right.index;
	});
	return candidates[0]?.value ?? null;
}

function findSizeCandidates(text: string): SizeCandidate[] {
	const candidates: SizeCandidate[] = [];
	const plainPattern = /(?:^|[\s\-_/])(\d+(?:\.\d+)?)\s*([BM])\b/gi;
	let match: RegExpExecArray | null = plainPattern.exec(text);
	while (match) {
		const num = Number.parseFloat(match[1] ?? "");
		const unit = (match[2] ?? "").toUpperCase();
		if (Number.isFinite(num) && num > 0) {
			const value = unit === "B" ? num * 1_000_000_000 : num * 1_000_000;
			candidates.push({ value: Math.round(value), index: match.index });
		}
		match = plainPattern.exec(text);
	}
	if (candidates.length > 0) {
		return candidates;
	}
	const expertPattern = /(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*([BM])\b/gi;
	match = expertPattern.exec(text);
	while (match) {
		const count = Number.parseFloat(match[1] ?? "");
		const per = Number.parseFloat(match[2] ?? "");
		const unit = (match[3] ?? "").toUpperCase();
		if (
			Number.isFinite(count) &&
			Number.isFinite(per) &&
			count > 0 &&
			per > 0
		) {
			const perValue = unit === "B" ? per * 1_000_000_000 : per * 1_000_000;
			candidates.push({
				value: Math.round(count * perValue),
				index: match.index,
			});
		}
		match = expertPattern.exec(text);
	}
	return candidates;
}
