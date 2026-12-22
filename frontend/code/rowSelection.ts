export const toggleRow = (
	selected: readonly string[],
	id: string,
	additive: boolean,
): string[] => {
	if (additive) {
		if (selected.includes(id)) {
			return selected.filter((item) => item !== id);
		}
		return [...selected, id];
	}
	if (selected.length === 1 && selected[0] === id) {
		return [];
	}
	return [id];
};

export const readIdList = (raw: string | null): string[] => {
	if (!raw) {
		return [];
	}
	if (!raw.startsWith("[")) {
		return [raw];
	}
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) {
			return [];
		}
		return parsed.filter(
			(item): item is string => typeof item === "string" && item.length > 0,
		);
	} catch {
		return [];
	}
};

export const writeIdList = (key: string, ids: readonly string[]): void => {
	try {
		if (ids.length === 0) {
			sessionStorage.removeItem(key);
			return;
		}
		sessionStorage.setItem(key, JSON.stringify(ids));
	} catch {
		// The browser refused session storage. The highlight still follows this visit.
	}
};
