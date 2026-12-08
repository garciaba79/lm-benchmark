import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import { getPageTitleKey } from "../code/shellRoutes.ts";
import { BreadcrumbBar } from "./BreadcrumbBar.tsx";
import { ConsoleDrawer } from "./ConsoleDrawer.tsx";
import classes from "./Shell.module.css";
import { Sidebar } from "./Sidebar.tsx";

export const Shell = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();

	useEffect(() => {
		const titleKey = getPageTitleKey(pathname);
		const pageTitle = titleKey ? t(titleKey) : t("app.title");
		document.title = `${pageTitle} · ${t("app.title")}`;
	}, [pathname, t]);

	return (
		<div className={classes.shell}>
			<Sidebar />
			<div className={classes.mainColumn}>
				<BreadcrumbBar />
				<main className={classes.content}>
					<Outlet />
				</main>
				<ConsoleDrawer />
			</div>
		</div>
	);
};
