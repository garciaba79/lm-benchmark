import { ArrowLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import { evaluationPath } from "../code/evaluationChoices.ts";
import { usePageChrome } from "../code/pageChrome.tsx";
import { scenarioDetailPath, scenarioListPath } from "../code/scenarioPaths.ts";
import { type Crumb, getCrumbs } from "../code/shellRoutes.ts";
import classes from "./BreadcrumbBar.module.css";

const crumbText = (
	crumb: Crumb,
	isCurrent: boolean,
	useCrumbLabel: boolean,
	crumbLabel: string | null,
	crumbTrail: readonly string[],
	translate: (key: string) => string,
): string => {
	if (crumb.label) {
		return crumb.label;
	}
	if (crumb.labelKey === "pages.results.scenario" && crumbTrail[0]) {
		return crumbTrail[0];
	}
	if (crumb.labelKey === "pages.results.model" && crumbTrail[1]) {
		return crumbTrail[1];
	}
	if (crumbLabel && crumb.labelKey === "pages.scenario.title") {
		return crumbLabel;
	}
	if (isCurrent && useCrumbLabel && crumbLabel) {
		return crumbLabel;
	}
	return translate(crumb.labelKey);
};

const visibleCrumbs = (
	crumbs: Crumb[],
	crumbTrail: readonly string[],
): Crumb[] => {
	const named: Crumb[] = [];
	for (const crumb of crumbs) {
		if (crumb.labelKey === "pages.results.scenario" && !crumbTrail[0]) {
			continue;
		}
		if (crumb.labelKey === "pages.results.model" && !crumbTrail[1]) {
			continue;
		}
		named.push(crumb);
	}
	return named;
};

export const BreadcrumbBar = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const navigate = useNavigate();
	const { crumbLabel, crumbTrail } = usePageChrome();
	const crumbs = visibleCrumbs(getCrumbs(pathname), crumbTrail);
	const lastIndex = crumbs.length - 1;
	const onModelsDetail = Boolean(
		matchPath({ path: "/models/:id", end: true }, pathname),
	);
	const onEvaluationDetail = Boolean(
		matchPath(
			{ path: "/evaluations/:scenarioId/:provider/:model", end: true },
			pathname,
		),
	);
	const conversation = matchPath(
		{
			path: "/evaluations/:scenarioId/:provider/:model/conversation",
			end: true,
		},
		pathname,
	);
	const conversationBack = conversationBackTarget(conversation?.params);
	const onScenarioAdd = Boolean(
		matchPath({ path: "/scenarios/add", end: true }, pathname),
	);
	const scenarioEdit = onScenarioAdd
		? null
		: matchPath({ path: "/scenarios/:id/edit", end: true }, pathname);
	const scenarioDetail = onScenarioAdd
		? null
		: matchPath({ path: "/scenarios/:id", end: true }, pathname);
	const scenarioBack = scenarioBackTarget(
		onScenarioAdd,
		scenarioEdit?.params.id,
		scenarioDetail?.params.id,
	);
	const editorBack = onScenarioAdd || Boolean(scenarioEdit);
	const onScenarioPromptEdit = Boolean(
		matchPath({ path: "/scenario-prompt/edit", end: true }, pathname),
	);
	const handlePromptBack = (): void => {
		if (historyIndex() > 0) {
			navigate(-1);
			return;
		}
		navigate("/scenario-prompt", { replace: true });
	};
	const handleEditorBack = (): void => {
		if (!scenarioBack) {
			return;
		}
		if (historyIndex() > 0) {
			navigate(-1);
			return;
		}
		navigate(scenarioBack, { replace: true });
	};
	const handleEvaluationBack = (): void => {
		if (historyIndex() > 0) {
			navigate(-1);
			return;
		}
		navigate("/evaluations", { replace: true });
	};

	return (
		<header className={classes.bar}>
			<nav aria-label={t("breadcrumb.label")}>
				<ol className={classes.list}>
					{crumbs.map((crumb, index) => {
						const isCurrent = index === lastIndex;
						const showSeparator = index < lastIndex;
						const label = crumbText(
							crumb,
							isCurrent,
							onModelsDetail || onEvaluationDetail,
							crumbLabel,
							crumbTrail,
							t,
						);
						return (
							<li
								key={crumb.labelKey}
								className={classes.item}
								aria-current={isCurrent ? "page" : undefined}
							>
								{crumb.to && !isCurrent ? (
									<Link className={classes.link} to={crumb.to}>
										{label}
									</Link>
								) : (
									<span className={classes.current}>{label}</span>
								)}
								{showSeparator ? (
									<ChevronRight
										className={classes.separator}
										size={14}
										strokeWidth={1.65}
										aria-hidden
									/>
								) : null}
							</li>
						);
					})}
				</ol>
			</nav>
			{onModelsDetail ? (
				<Link className={classes.back} to="/models">
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.models.back")}
				</Link>
			) : null}
			{onEvaluationDetail ? (
				<button
					type="button"
					className={classes.back}
					onClick={handleEvaluationBack}
				>
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.evaluations.detailBack")}
				</button>
			) : null}
			{conversationBack ? (
				<Link className={classes.back} to={conversationBack}>
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.evaluations.back")}
				</Link>
			) : null}
			{scenarioBack && editorBack ? (
				<button
					type="button"
					className={classes.back}
					onClick={handleEditorBack}
				>
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.scenario.back")}
				</button>
			) : null}
			{scenarioBack && !editorBack ? (
				<Link className={classes.back} to={scenarioBack}>
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.scenario.back")}
				</Link>
			) : null}
			{onScenarioPromptEdit ? (
				<button
					type="button"
					className={classes.back}
					onClick={handlePromptBack}
				>
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.scenarioPrompt.back")}
				</button>
			) : null}
		</header>
	);
};

const scenarioBackTarget = (
	adding: boolean,
	editId: string | undefined,
	detailId: string | undefined,
): string | null => {
	if (adding) {
		return scenarioListPath();
	}
	if (editId) {
		return scenarioDetailPath(decodeRouteId(editId));
	}
	if (detailId) {
		return scenarioListPath();
	}
	return null;
};

const historyIndex = (): number => {
	const state = window.history.state as { idx?: number } | null;
	if (!state || typeof state.idx !== "number") {
		return 0;
	}
	return state.idx;
};

const decodeRouteId = (value: string): string => {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
};

const conversationBackTarget = (
	params:
		| {
				scenarioId?: string;
				provider?: string;
				model?: string;
		  }
		| undefined,
): string | null => {
	if (!params?.scenarioId || !params.provider || !params.model) {
		return null;
	}
	return evaluationPath(
		decodeRouteId(params.scenarioId),
		decodeRouteId(params.provider),
		decodeRouteId(params.model),
	);
};
