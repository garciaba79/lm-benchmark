import { ChevronUp } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import classes from "./ConsoleDrawer.module.css";

export const ConsoleDrawer = () => {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);

	const handleToggle = (): void => {
		setOpen((current) => !current);
	};

	const toggleLabel = open ? t("console.collapse") : t("console.expand");
	const bodyClass = open ? classes.body : `${classes.body} ${classes.hidden}`;

	return (
		<footer className={classes.drawer}>
			<div className={classes.header}>
				<button
					type="button"
					className={classes.toggle}
					aria-expanded={open}
					aria-controls="console-log"
					aria-label={toggleLabel}
					onClick={handleToggle}
				>
					<ChevronUp size={14} strokeWidth={1.65} aria-hidden />
					<span>{t("console.label")}</span>
				</button>
				<div className={classes.status}>
					<span>{t("console.ready")}</span>
					<span className={classes.dot} aria-hidden />
				</div>
			</div>
			<div id="console-log" className={bodyClass} hidden={!open}>
				{t("console.placeholder")}
			</div>
		</footer>
	);
};
