import { useTranslation } from "react-i18next";
import help from "../HelpPopover.module.css";
import { HelpPopover } from "../HelpPopover.tsx";

export const ListSelectionHelp = () => {
	const { t } = useTranslation();

	return (
		<HelpPopover
			label={t("listSelection.label")}
			title={t("listSelection.title")}
			variant="shortcuts"
		>
			<ul className={help.list}>
				<li className={help.item}>{t("listSelection.arrows")}</li>
				<li className={help.item}>{t("listSelection.space")}</li>
				<li className={help.item}>{t("listSelection.click")}</li>
				<li className={help.item}>{t("listSelection.ctrl")}</li>
			</ul>
		</HelpPopover>
	);
};
