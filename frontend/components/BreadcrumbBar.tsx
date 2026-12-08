import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { getCrumbs } from "../code/shellRoutes.ts";
import classes from "./BreadcrumbBar.module.css";

export const BreadcrumbBar = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const crumbs = getCrumbs(pathname);
	const lastIndex = crumbs.length - 1;

	return (
		<header className={classes.bar}>
			<nav aria-label={t("breadcrumb.label")}>
				<ol className={classes.list}>
					{crumbs.map((crumb, index) => {
						const isCurrent = index === lastIndex;
						const showSeparator = index < lastIndex;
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
									<span className={classes.current}>{t(crumb.labelKey)}</span>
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
		</header>
	);
};
