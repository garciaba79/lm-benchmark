import { useMantineColorScheme } from "@mantine/core";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import { loadSettingsStatus } from "../code/settingsStatus.ts";
import { getPageTitleKey } from "../code/shellRoutes.ts";
import { i18n } from "../lib/i18n.ts";
import { BreadcrumbBar } from "./BreadcrumbBar.tsx";
import { ConsoleDrawer } from "./ConsoleDrawer.tsx";
import classes from "./Shell.module.css";
import { Sidebar } from "./Sidebar.tsx";

export const Shell = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const { setColorScheme } = useMantineColorScheme();

	useEffect(() => {
		const titleKey = getPageTitleKey(pathname);
		const pageTitle = titleKey ? t(titleKey) : t("app.title");
		document.title = `${pageTitle} · ${t("app.title")}`;
	}, [pathname, t]);

	useEffect(() => {
		let active = true;
		loadSettingsStatus()
			.then((status) => {
				if (!active) {
					return;
				}
				setColorScheme(status.appearance.colorMode);
				void i18n.changeLanguage(status.language);
			})
			.catch(() => {
				return;
			});
		return () => {
			active = false;
		};
	}, [setColorScheme]);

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
