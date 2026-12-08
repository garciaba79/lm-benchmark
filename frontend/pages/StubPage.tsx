import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { getPageTitleKey } from "../code/shellRoutes.ts";
import classes from "./page.module.css";

export const StubPage = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const titleKey = getPageTitleKey(pathname);
	const title = titleKey ? t(titleKey) : t("app.title");

	return (
		<div>
			<h1 className={classes.title}>{title}</h1>
			<p className={classes.description}>{t("pages.placeholder")}</p>
		</div>
	);
};
