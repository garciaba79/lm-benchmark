import { matchPath } from "react-router-dom";

export type NavIcon =
	| "list"
	| "fileText"
	| "chartColumn"
	| "database"
	| "refreshCw"
	| "play"
	| "sliders"
	| "squareCheck"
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
				match: "exact",
			},
			{
				to: "/inference",
				labelKey: "nav.inference",
				icon: "sliders",
				match: "exact",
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

export const stubPaths = [
	"/results",
	"/results/:scenarioId/:modelKey",
	"/evaluations",
	"/evaluations/:scenarioId/:modelKey",
	"/evaluate",
] as const;

interface CrumbPattern {
	pattern: string;
	crumbs: (params: Record<string, string | undefined>) => Crumb[];
}

// Group labels are not routes. They link to the first page in that group.
const dataGroup: Crumb = { labelKey: "nav.groups.data", to: "/models" };
const actionsGroup: Crumb = {
	labelKey: "nav.groups.actions",
	to: "/update-models",
};

const encodedScenarioPath = (root: string, id: string | undefined): string => {
	const raw = id ?? "";
	let decoded = raw;
	try {
		decoded = decodeURIComponent(raw);
	} catch {
		decoded = raw;
	}
	return `${root}/${encodeURIComponent(decoded)}`;
};

const crumbPatterns: CrumbPattern[] = [
	{
		pattern: "/scenarios/add",
		crumbs: () => {
			return [
				dataGroup,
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
				dataGroup,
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
				dataGroup,
				{ labelKey: "nav.scenarios", to: "/scenarios" },
				{ labelKey: "pages.scenario.title", to: null },
			];
		},
	},
	{
		pattern: "/scenarios",
		crumbs: () => {
			return [dataGroup, { labelKey: "nav.scenarios", to: null }];
		},
	},
	{
		pattern: "/results/:scenarioId/:modelKey",
		crumbs: () => {
			return [
				dataGroup,
				{ labelKey: "nav.results", to: "/results" },
				{ labelKey: "pages.result.title", to: null },
			];
		},
	},
	{
		pattern: "/results",
		crumbs: () => {
			return [dataGroup, { labelKey: "nav.results", to: null }];
		},
	},
	{
		pattern: "/evaluations/:scenarioId/:modelKey",
		crumbs: () => {
			return [
				dataGroup,
				{ labelKey: "nav.evaluations", to: "/evaluations" },
				{ labelKey: "pages.evaluation.title", to: null },
			];
		},
	},
	{
		pattern: "/evaluations",
		crumbs: () => {
			return [dataGroup, { labelKey: "nav.evaluations", to: null }];
		},
	},
	{
		pattern: "/models/:id",
		crumbs: () => {
			return [
				dataGroup,
				{ labelKey: "nav.models", to: "/models" },
				{ labelKey: "pages.models.detailTitle", to: null },
			];
		},
	},
	{
		pattern: "/models",
		crumbs: () => {
			return [dataGroup, { labelKey: "nav.models", to: null }];
		},
	},
	{
		pattern: "/benchmark/models/:id",
		crumbs: () => {
			return [
				actionsGroup,
				{ labelKey: "nav.benchmark", to: "/benchmark" },
				{ labelKey: "nav.models", to: "/models" },
				{ labelKey: "pages.models.detailTitle", to: null },
			];
		},
	},
	{
		pattern: "/benchmark/scenarios/:id/edit",
		crumbs: (params) => {
			const scenarioPath = encodedScenarioPath(
				"/benchmark/scenarios",
				params.id,
			);
			return [
				actionsGroup,
				{ labelKey: "nav.benchmark", to: "/benchmark" },
				{ labelKey: "pages.scenario.title", to: scenarioPath },
				{ labelKey: "pages.scenarioEdit.title", to: null },
			];
		},
	},
	{
		pattern: "/benchmark/scenarios/:id",
		crumbs: () => {
			return [
				actionsGroup,
				{ labelKey: "nav.benchmark", to: "/benchmark" },
				{ labelKey: "pages.scenario.title", to: null },
			];
		},
	},
	{
		pattern: "/benchmark",
		crumbs: () => {
			return [actionsGroup, { labelKey: "nav.benchmark", to: null }];
		},
	},
	{
		pattern: "/update-models",
		crumbs: () => {
			return [actionsGroup, { labelKey: "nav.updateModels", to: null }];
		},
	},
	{
		pattern: "/inference",
		crumbs: () => {
			return [actionsGroup, { labelKey: "nav.inference", to: null }];
		},
	},
	{
		pattern: "/evaluate",
		crumbs: () => {
			return [actionsGroup, { labelKey: "nav.evaluate", to: null }];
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
