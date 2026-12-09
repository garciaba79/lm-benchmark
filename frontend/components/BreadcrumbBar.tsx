import { ArrowLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, matchPath, useLocation } from "react-router-dom";
import { usePageChrome } from "../code/pageChrome.tsx";
import { getCrumbs } from "../code/shellRoutes.ts";
import classes from "./BreadcrumbBar.module.css";

export const BreadcrumbBar = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const { crumbLabel } = usePageChrome();
	const crumbs = getCrumbs(pathname);
	const lastIndex = crumbs.length - 1;
	const isModelDetail = Boolean(
		matchPath({ path: "/models/:id", end: true }, pathname),
	);

	return (
		<header className={classes.bar}>
			<nav aria-label={t("breadcrumb.label")}>
				<ol className={classes.list}>
					{crumbs.map((crumb, index) => {
						const isCurrent = index === lastIndex;
						const showSeparator = index < lastIndex;
						const label =
							isCurrent && isModelDetail && crumbLabel
								? crumbLabel
								: t(crumb.labelKey);
						return (
							<li
								key={crumb.labelKey}
								className={classes.item}
								aria-current={isCurrent ? "page" : undefined}
							>
								{crumb.to && !isCurrent ? (
									<Link className={classes.link} to={crumb.to}>
										{t(crumb.labelKey)}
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
			{isModelDetail ? (
				<Link className={classes.back} to="/models">
					<ArrowLeft size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.models.back")}
				</Link>
			) : null}
		</header>
	);
};
