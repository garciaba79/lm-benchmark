/**
 * The scenario business key is `category/name`.
 * The route uses the document id. Other collections store this key.
 */

export const normalizeCategory = (value: string): string => {
	return value
		.trim()
		.toLowerCase()
		.replaceAll("/", "")
		.replace(/\s+/g, " ")
		.trim();
};

export const normalizeScenarioName = (value: string): string => {
	return value
		.trim()
		.toLowerCase()
		.replaceAll("/", " ")
		.replace(/\s+/g, " ")
		.trim();
};

export const scenarioKey = (category: string, name: string): string | null => {
	const group = normalizeCategory(category);
	const label = normalizeScenarioName(name);
	if (!group || !label) {
		return null;
	}
	return `${group}/${label}`;
};

/**
 * Keep the stored key when the name and category are unchanged.
 * A category change keeps the current name segment. A name change
 * replaces that segment. This avoids rebuilding the key from a long title.
 */
export const nextScenarioKey = (
	current: {
		scenario: string;
		name: string;
		category: string | null | undefined;
	},
	draft: { name: string; category: string },
): string | null => {
	const category = normalizeCategory(draft.category);
	const name = draft.name.trim();
	if (!category || !name) {
		return null;
	}
	const categorySame = category === normalizeCategory(current.category ?? "");
	const nameSame = name === current.name.trim();
	const stored = current.scenario.trim();
	if (categorySame && nameSame && stored) {
		return stored;
	}
	const namePart = nameSame ? nameSegment(stored) : normalizeScenarioName(name);
	if (!namePart) {
		return null;
	}
	return `${category}/${namePart}`;
};

const nameSegment = (scenario: string): string => {
	const parts = scenario.split("/").filter((part) => part.length > 0);
	if (parts.length >= 2) {
		return parts.slice(1).join("/");
	}
	return normalizeScenarioName(scenario);
};

export const scenarioPath = (
	category: string | null | undefined,
	name: string,
	fallback: string,
): string => {
	const key = scenarioKey(category ?? "", name);
	if (key) {
		return key;
	}
	return fallback;
};

export const isDocumentId = (value: string): boolean => {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
		value,
	);
};
