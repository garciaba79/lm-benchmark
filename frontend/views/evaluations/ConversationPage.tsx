import { useTranslation } from "react-i18next";
import classes from "../page.module.css";

export const ConversationPage = () => {
	const { t } = useTranslation();

	return (
		<div>
			<h1 className={classes.title}>
				{t("pages.evaluations.conversationTitle")}
			</h1>
			<p className={classes.description}>{t("pages.placeholder")}</p>
		</div>
	);
};
