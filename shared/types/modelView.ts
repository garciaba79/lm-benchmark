/**
 * Public model list served to the Models pages.
 * Counts are read from results, scores, and the newest root stats document.
 */

export const modelFilters = ["active", "inactive", "all"] as const;

export type ModelFilter = (typeof modelFilters)[number];

export interface ModelOverview {
	resultCount: number;
	evaluationCount: number;
	avgTps: number | null;
}

export interface ModelView {
	id: string;
	key: string;
	displayName: string | null;
	architecture: string | null;
	params: string | null;
	paramEstimate: number | null;
	quant: string | null;
	sizeGb: number | null;
	publisher: string | null;
	active: boolean;
	overview: ModelOverview;
}

export interface ModelListPayload {
	filter: ModelFilter;
	lastModelsRefresh: string | null;
	models: ModelView[];
}
