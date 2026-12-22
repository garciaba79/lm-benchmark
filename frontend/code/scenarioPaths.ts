export const scenarioListPath = (): string => {
	return "/scenarios";
};

export const scenarioDetailPath = (id: string): string => {
	return `/scenarios/${encodeURIComponent(id)}`;
};

export const scenarioEditPath = (id: string): string => {
	return `/scenarios/${encodeURIComponent(id)}/edit`;
};

export const scenarioAddPath = (): string => {
	return "/scenarios/add";
};
