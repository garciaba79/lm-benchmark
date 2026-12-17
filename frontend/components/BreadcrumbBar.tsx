import { ArrowLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, matchPath, useLocation } from "react-router-dom";
import { usePageChrome } from "../code/pageChrome.tsx";
import { getCrumbs } from "../code/shellRoutes.ts";
import classes from "./BreadcrumbBar.module.css";

const crumbText = (
	labelKey: string,
	isCurrent: boolean,
	isModelDetail: boolean,
	crumbLabel: string | null,
	translate: (key: string) => string,
): string => {
	if (crumbLabel && labelKey === "pages.scenario.title") {
		return crumbLabel;
	}
	if (isCurrent && isModelDetail && crumbLabel) {
		return crumbLabel;
	}
	return translate(labelKey);
};

export const BreadcrumbBar = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const { crumbLabel } = usePageChrome();
	const crumbs = getCrumbs(pathname);
	const lastIndex = crumbs.length - 1;
	const onModelsDetail = Boolean(
		matchPath({ path: "/models/:id", end: true }, pathname),
	);
	const onBenchmarkModel = Boolean(
		matchPath({ path: "/benchmark/models/:id", end: true }, pathname),
	);
	const isModelDetail = onModelsDetail || onBenchmarkModel;

	return (
		<header className={classes.bar}>
			<nav aria-label={t("breadcrumb.label")}>
				<ol className={classes.list}>
					{crumbs.map((crumb, index) => {
						const isCurrent = index === lastIndex;
						const showSeparator = index < lastIndex;
						const label = crumbText(
							crumb.labelKey,
							isCurrent,
							isModelDetail,
							crumbLabel,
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
			{onBenchmarkModel ? (
				<Link className={classes.back} to="/benchmark">
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.models.backToBenchmark")}
				</Link>
			) : null}
		</header>
	);
};
