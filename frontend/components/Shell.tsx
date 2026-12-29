import { useMantineColorScheme } from "@mantine/core";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import { PageChromeProvider, usePageChrome } from "../code/pageChrome.tsx";
import { loadSettingsStatus } from "../code/settingsStatus.ts";
import { getPageTitleKey } from "../code/shellRoutes.ts";
import { i18n } from "../lib/i18n.ts";
import { AppErrorBoundary } from "./AppErrorBoundary.tsx";
import { BreadcrumbBar } from "./BreadcrumbBar.tsx";
import { ConsoleHost } from "./ConsoleHost.tsx";
import classes from "./Shell.module.css";
import { Sidebar } from "./Sidebar.tsx";

export const Shell = () => {
	return (
		<PageChromeProvider>
			<ShellFrame />
		</PageChromeProvider>
	);
};

const ShellFrame = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const { setColorScheme } = useMantineColorScheme();
	const setColorSchemeRef = useRef(setColorScheme);
	setColorSchemeRef.current = setColorScheme;
	const { crumbLabel } = usePageChrome();

	useEffect(() => {
		const titleKey = getPageTitleKey(pathname);
		const pageTitle = crumbLabel ?? (titleKey ? t(titleKey) : t("app.title"));
		document.title = `${pageTitle} · ${t("app.title")}`;
	}, [pathname, t, crumbLabel]);

	useEffect(() => {
		let active = true;
		loadSettingsStatus()
			.then((status) => {
				if (!active) {
					return;
				}
				setColorSchemeRef.current(status.appearance.colorMode);
				void i18n.changeLanguage(status.language);
			})
			.catch(() => {
				return;
			});
		return () => {
			active = false;
		};
	}, []);

	return (
		<div className={classes.shell}>
			<Sidebar />
			<div className={classes.mainColumn}>
				<BreadcrumbBar />
				<main className={classes.content}>
					<AppErrorBoundary fallback={null}>
						<Outlet />
					</AppErrorBoundary>
				</main>
				<ConsoleHost />
			</div>
		</div>
	);
};
