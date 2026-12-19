import type { TFunction } from "i18next";

export const itemCount = (
	count: number,
	oneKey: string,
	manyKey: string,
	translate: TFunction,
): string => {
	if (count === 1) {
		return translate(oneKey);
	}
	return translate(manyKey, { count });
};

export const scenarioModelCount = (
	scenarios: number,
	models: number,
	translate: TFunction,
): string => {
	if (scenarios === 1 && models === 1) {
		return translate("pages.counts.scenarioAndModelOne");
	}
	if (scenarios === 1) {
		return translate("pages.counts.oneScenarioAndModels", { count: models });
	}
	if (models === 1) {
		return translate("pages.counts.scenariosAndOneModel", {
			count: scenarios,
		});
	}
	return translate("pages.counts.scenariosAndModels", {
		scenarios,
		models,
	});
};
