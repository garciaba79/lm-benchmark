import { SegmentedControl, useMantineColorScheme } from "@mantine/core";
import { useTranslation } from "react-i18next";
import classes from "./page.module.css";

const themeValues = ["light", "dark", "auto"] as const;

type ThemeValue = (typeof themeValues)[number];

const isThemeValue = (value: string): value is ThemeValue => {
	for (const themeValue of themeValues) {
		if (themeValue === value) {
			return true;
		}
	}
	return false;
};

export const SettingsPage = () => {
	const { t, i18n } = useTranslation();
	const { colorScheme, setColorScheme } = useMantineColorScheme();

	const handleThemeChange = (value: string): void => {
		if (!isThemeValue(value)) {
			return;
		}
		setColorScheme(value);
	};

	const handleLanguageChange = (value: string): void => {
		void i18n.changeLanguage(value);
	};

	return (
		<div>
			<h1 className={classes.title}>{t("pages.settings.title")}</h1>
			<p className={classes.description}>{t("pages.settings.description")}</p>
			<div className={classes.sections}>
				<section>
					<h2 className={classes.sectionTitle}>
						{t("settings.appearance.title")}
					</h2>
					<div className={classes.field}>
						<span className={classes.fieldLabel} id="color-theme-label">
							{t("settings.appearance.theme")}
						</span>
						<SegmentedControl
							aria-labelledby="color-theme-label"
							value={colorScheme}
							onChange={handleThemeChange}
							radius={4}
							data={[
								{ value: "light", label: t("settings.appearance.light") },
								{ value: "dark", label: t("settings.appearance.dark") },
								{ value: "auto", label: t("settings.appearance.system") },
							]}
							classNames={{ label: classes.segmentLabel }}
						/>
					</div>
				</section>
				<section>
					<h2 className={classes.sectionTitle}>
						{t("settings.language.title")}
					</h2>
					<div className={classes.field}>
						<span className={classes.fieldLabel} id="language-label">
							{t("settings.language.label")}
						</span>
						<SegmentedControl
							aria-labelledby="language-label"
							value="en"
							onChange={handleLanguageChange}
							radius={4}
							data={[{ value: "en", label: t("settings.language.english") }]}
							classNames={{ label: classes.segmentLabel }}
						/>
						<p className={classes.note}>{t("settings.language.note")}</p>
					</div>
				</section>
			</div>
		</div>
	);
};
