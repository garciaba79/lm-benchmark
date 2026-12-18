export const scenarioListPath = (pathname: string): string => {
	if (pathname.startsWith("/benchmark")) {
		return "/benchmark";
	}
	return "/scenarios";
};

export const scenarioDetailPath = (pathname: string, id: string): string => {
	if (pathname.startsWith("/benchmark")) {
		return `/benchmark/scenarios/${encodeURIComponent(id)}`;
	}
	return `/scenarios/${encodeURIComponent(id)}`;
};

export const scenarioEditPath = (pathname: string, id: string): string => {
	if (pathname.startsWith("/benchmark")) {
		return `/benchmark/scenarios/${encodeURIComponent(id)}/edit`;
	}
	return `/scenarios/${encodeURIComponent(id)}/edit`;
};

export const scenarioAddPath = (): string => {
	return "/scenarios/add";
};
