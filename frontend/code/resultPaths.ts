export const resultsPath = (): string => {
	return "/results";
};

export const resultPath = (scenarioId: string, modelId: string): string => {
	return `/results/scenarios/${encodeURIComponent(scenarioId)}/models/${encodeURIComponent(modelId)}`;
};
