import { matchPath } from "react-router-dom";
import { evaluationPath } from "./evaluationChoices.ts";

export type NavIcon =
	| "list"
	| "fileText"
	| "chartColumn"
	| "database"
	| "refreshCw"
	| "play"
	| "sliders"
	| "squareCheck"
	| "messageSquareText"
	| "settings";

export interface NavItem {
	to: string;
	labelKey: string;
	icon: NavIcon;
	match: "exact" | "prefix";
}

export interface NavGroup {
	id: "data" | "actions";
	labelKey: string;
	items: NavItem[];
}

export interface Crumb {
	labelKey: string;
	label?: string;
	to: string | null;
}

export const navGroups: NavGroup[] = [
	{
		id: "data",
		labelKey: "nav.groups.data",
		items: [
			{ to: "/models", labelKey: "nav.models", icon: "list", match: "prefix" },
			{
				to: "/scenarios",
				labelKey: "nav.scenarios",
				icon: "fileText",
				match: "prefix",
			},
			{
				to: "/results",
				labelKey: "nav.results",
				icon: "chartColumn",
				match: "prefix",
			},
			{
				to: "/evaluations",
				labelKey: "nav.evaluations",
				icon: "database",
				match: "prefix",
			},
		],
	},
	{
		id: "actions",
		labelKey: "nav.groups.actions",
		items: [
			{
				to: "/update-models",
				labelKey: "nav.updateModels",
				icon: "refreshCw",
				match: "exact",
			},
			{
				to: "/benchmark",
				labelKey: "nav.benchmark",
				icon: "play",
				match: "prefix",
			},
			{
				to: "/evaluate",
				labelKey: "nav.evaluate",
				icon: "squareCheck",
				match: "prefix",
			},
			{
				to: "/inference-settings",
				labelKey: "nav.inference",
				icon: "sliders",
				match: "exact",
			},
			{
				to: "/scenario-prompt",
				labelKey: "nav.scenarioPrompt",
				icon: "messageSquareText",
				match: "prefix",
			},
		],
	},
];

export const settingsItem: NavItem = {
	to: "/settings",
	labelKey: "nav.settings",
	icon: "settings",
	match: "exact",
};

interface CrumbPattern {
	pattern: string;
	crumbs: (params: Record<string, string | undefined>) => Crumb[];
}

const encodedScenarioPath = (root: string, id: string | undefined): string => {
	return `${root}/${encodeURIComponent(decodeParam(id))}`;
};

const decodeParam = (value: string | undefined): string => {
	const raw = value ?? "";
	try {
		return decodeURIComponent(raw);
	} catch {
		return raw;
	}
};

const crumbPatterns: CrumbPattern[] = [
	{
		pattern: "/scenarios/add",
		crumbs: () => {
			return [
				{ labelKey: "nav.scenarios", to: "/scenarios" },
				{ labelKey: "pages.scenarioEdit.addTitle", to: null },
			];
		},
	},
	{
		pattern: "/scenarios/:id/edit",
		crumbs: (params) => {
			const scenarioPath = encodedScenarioPath("/scenarios", params.id);
			return [
				{ labelKey: "nav.scenarios", to: "/scenarios" },
				{ labelKey: "pages.scenario.title", to: scenarioPath },
				{ labelKey: "pages.scenarioEdit.title", to: null },
			];
		},
	},
	{
		pattern: "/scenarios/:id",
		crumbs: () => {
			return [
				{ labelKey: "nav.scenarios", to: "/scenarios" },
				{ labelKey: "pages.scenario.title", to: null },
			];
		},
	},
	{
		pattern: "/scenarios",
		crumbs: () => {
			return [{ labelKey: "nav.scenarios", to: null }];
		},
	},
	{
		pattern: "/results/scenarios/:scenarioId/models/:modelId",
		crumbs: () => {
			return [
				{ labelKey: "nav.results", to: "/results" },
				{ labelKey: "pages.results.scenario", to: null },
				{ labelKey: "pages.results.model", to: null },
			];
		},
	},
	{
		pattern: "/results",
		crumbs: () => {
			return [{ labelKey: "nav.results", to: null }];
		},
	},
	{
		pattern: "/evaluations/:scenarioId/:provider/:model/conversation",
		crumbs: (params) => {
			const reader = evaluationPath(
				decodeParam(params.scenarioId),
				decodeParam(params.provider),
				decodeParam(params.model),
			);
			return [
				{ labelKey: "nav.evaluations", to: "/evaluations" },
				{ labelKey: "pages.evaluation.title", to: reader },
				{ labelKey: "pages.evaluations.conversationTitle", to: null },
			];
		},
	},
	{
		pattern: "/evaluations/:scenarioId/:provider/:model",
		crumbs: () => {
			return [
				{ labelKey: "nav.evaluations", to: "/evaluations" },
				{ labelKey: "pages.evaluation.title", to: null },
			];
		},
	},
	{
		pattern: "/evaluations",
		crumbs: () => {
			return [{ labelKey: "nav.evaluations", to: null }];
		},
	},
	{
		pattern: "/models/:id",
		crumbs: () => {
			return [
				{ labelKey: "nav.models", to: "/models" },
				{ labelKey: "pages.models.detailTitle", to: null },
			];
		},
	},
	{
		pattern: "/models",
		crumbs: () => {
			return [{ labelKey: "nav.models", to: null }];
		},
	},
	{
		pattern: "/benchmark",
		crumbs: () => {
			return [{ labelKey: "nav.benchmark", to: null }];
		},
	},
	{
		pattern: "/update-models",
		crumbs: () => {
			return [{ labelKey: "nav.updateModels", to: null }];
		},
	},
	{
		pattern: "/inference-settings",
		crumbs: () => {
			return [{ labelKey: "nav.inference", to: null }];
		},
	},
	{
		pattern: "/scenario-prompt/edit",
		crumbs: () => {
			return [
				{ labelKey: "nav.scenarioPrompt", to: "/scenario-prompt" },
				{ labelKey: "pages.scenarioPrompt.editCrumb", to: null },
			];
		},
	},
	{
		pattern: "/scenario-prompt",
		crumbs: () => {
			return [{ labelKey: "nav.scenarioPrompt", to: null }];
		},
	},
	{
		pattern: "/evaluate",
		crumbs: () => {
			return [{ labelKey: "nav.evaluate", to: null }];
		},
	},
	{
		pattern: "/settings",
		crumbs: () => {
			return [{ labelKey: "pages.settings.title", to: null }];
		},
	},
];

export const getCrumbs = (pathname: string): Crumb[] => {
	for (const entry of crumbPatterns) {
		const match = matchPath({ path: entry.pattern, end: true }, pathname);
		if (!match) {
			continue;
		}
		return entry.crumbs(match.params);
	}
	return [];
};

export const getPageTitleKey = (pathname: string): string | null => {
	const crumbs = getCrumbs(pathname);
	const current = crumbs[crumbs.length - 1];
	if (!current) {
		return null;
	}
	return current.labelKey;
};
