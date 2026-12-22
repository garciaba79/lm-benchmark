import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { itemCount, scenarioModelCount } from "../code/itemCount.ts";
import { getPageTitleKey } from "../code/shellRoutes.ts";
import { usePageCounts } from "../hooks/usePageCounts.ts";
import classes from "./page.module.css";

export const StubPage = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const counts = usePageCounts();
	const titleKey = getPageTitleKey(pathname);
	const title = titleKey ? t(titleKey) : t("app.title");
	const count = countLine(pathname, counts, t);

	return (
		<div>
			<h1 className={classes.title}>{title}</h1>
			<p className={classes.description}>{t("pages.placeholder")}</p>
			{count ? <p className={classes.count}>{count}</p> : null}
		</div>
	);
};

const countLine = (
	pathname: string,
	counts: ReturnType<typeof usePageCounts>,
	translate: TFunction,
): string | null => {
	if (!counts) {
		return null;
	}
	if (pathname === "/results" || pathname.startsWith("/results/")) {
		return itemCount(
			counts.results,
			"pages.counts.resultOne",
			"pages.counts.results",
			translate,
		);
	}
	if (pathname === "/evaluations" || pathname.startsWith("/evaluations/")) {
		return itemCount(
			counts.evaluations,
			"pages.counts.evaluationOne",
			"pages.counts.evaluations",
			translate,
		);
	}
	if (pathname === "/evaluate") {
		return scenarioModelCount(counts.scenarios, counts.models, translate);
	}
	return null;
};
