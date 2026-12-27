export const resultsPath = (): string => {
	return "/results";
};

export const resultPath = (scenario: string, modelKey: string): string => {
	return `/results/${encodeURIComponent(scenario)}/${encodeURIComponent(modelKey)}`;
};
