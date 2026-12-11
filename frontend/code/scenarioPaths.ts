export const scenarioListPath = (pathname: string): string => {
	if (pathname.startsWith("/benchmark")) {
		return "/benchmark";
	}
	return "/scenarios";
};

export const scenarioEditPath = (
	pathname: string,
	scenarioId: string,
): string => {
	const id = encodeURIComponent(scenarioId);
	if (pathname.startsWith("/benchmark")) {
		return `/benchmark/scenarios/${id}/edit`;
	}
	return `/scenarios/${id}/edit`;
};
