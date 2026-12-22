import { NativeSelect, TextInput } from "@mantine/core";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { defaultConsoleSettings, type SettingsStatus } from "shared/types";
import { saveSettings } from "../code/settingsStatus.ts";
import check from "../components/check.module.css";
import classes from "./SettingsPage.module.css";

const themes = ["dark", "light", "match"] as const;
const filters = ["both", "info", "errors"] as const;

const inputNames = {
	root: classes.languageControl,
	input: classes.languageInput,
};

export const ConsoleSettingsForm = ({
	status,
	onSaved,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
}) => {
	const { t } = useTranslation();
	const stored = status.console;
	const [theme, setTheme] = useState(stored.theme);
	const [height, setHeight] = useState(String(stored.heightPx));
	const [keepLast, setKeepLast] = useState(String(stored.keepLast));
	const [maxLength, setMaxLength] = useState(String(stored.maxLength));
	const [titleLength, setTitleLength] = useState(String(stored.titleLength));
	const [progressHold, setProgressHold] = useState(
		String(
			stored.progressHoldSeconds ?? defaultConsoleSettings.progressHoldSeconds,
		),
	);
	const [fontSize, setFontSize] = useState(String(stored.fontSize));
	const [filter, setFilter] = useState(stored.filter);
	const [showTimestamps, setShowTimestamps] = useState(stored.showTimestamps);
	const [autoScroll, setAutoScroll] = useState(stored.autoScroll);
	const [showErrors, setShowErrors] = useState(stored.showErrors);
	const [showStacks, setShowStacks] = useState(stored.showStacks);
	const [frontend, setFrontend] = useState(stored.sources.frontend);
	const [backend, setBackend] = useState(stored.sources.backend);
	const [process, setProcess] = useState(stored.sources.process);
	const [error, setError] = useState("");

	const save = (patch: Record<string, unknown>): void => {
		setError("");
		void saveSettings({ console: patch })
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(
					saveError instanceof Error ? saveError.message : String(saveError),
				);
			});
	};

	const saveNumber = (
		raw: string,
		current: number,
		read: (value: string) => number | null,
		field:
			| "heightPx"
			| "keepLast"
			| "maxLength"
			| "titleLength"
			| "fontSize"
			| "progressHoldSeconds",
	): void => {
		const parsed = read(raw);
		if (parsed === null) {
			setError(t("settings.console.invalid"));
			return;
		}
		if (parsed === current) {
			setError("");
			return;
		}
		save({ [field]: parsed });
	};

	return (
		<section className={classes.section} aria-labelledby="section-console">
			<div>
				<h2 id="section-console" className={classes.sectionTitle}>
					{t("settings.console.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.console.description")}
				</p>
			</div>
			<form
				className={classes.form}
				onSubmit={(event) => {
					event.preventDefault();
				}}
			>
				<Field label={t("settings.console.theme")} htmlFor="console-theme">
					<NativeSelect
						id="console-theme"
						value={theme}
						onChange={(event) => {
							const value = event.currentTarget.value;
							if (value === "dark" || value === "light" || value === "match") {
								setTheme(value);
								save({ theme: value });
							}
						}}
						radius={4}
						data={themes.map((value) => ({
							value,
							label: t(`settings.console.themes.${value}`),
						}))}
						classNames={inputNames}
					/>
				</Field>
				<Field
					label={t("settings.console.height")}
					htmlFor="console-height"
					hint={t("settings.console.heightHint")}
				>
					<TextInput
						id="console-height"
						value={height}
						onChange={(event) => {
							setHeight(event.currentTarget.value);
						}}
						onBlur={() => {
							saveNumber(
								height,
								stored.heightPx,
								(value) => {
									return whole(value, 160, 640);
								},
								"heightPx",
							);
						}}
						inputMode="numeric"
						radius={4}
						classNames={inputNames}
					/>
				</Field>
				<Field label={t("settings.console.keepLast")} htmlFor="console-keep">
					<TextInput
						id="console-keep"
						value={keepLast}
						onChange={(event) => {
							setKeepLast(event.currentTarget.value);
						}}
						onBlur={() => {
							saveNumber(
								keepLast,
								stored.keepLast,
								(value) => {
									return whole(value, 1, 200);
								},
								"keepLast",
							);
						}}
						inputMode="numeric"
						radius={4}
						classNames={inputNames}
					/>
				</Field>
				<Field label={t("settings.console.maxLength")} htmlFor="console-length">
					<TextInput
						id="console-length"
						value={maxLength}
						onChange={(event) => {
							setMaxLength(event.currentTarget.value);
						}}
						onBlur={() => {
							saveNumber(
								maxLength,
								stored.maxLength,
								(value) => {
									return whole(value, 40, 4000);
								},
								"maxLength",
							);
						}}
						inputMode="numeric"
						radius={4}
						classNames={inputNames}
					/>
				</Field>
				<Field
					label={t("settings.console.titleLength")}
					htmlFor="console-title"
				>
					<TextInput
						id="console-title"
						value={titleLength}
						onChange={(event) => {
							setTitleLength(event.currentTarget.value);
						}}
						onBlur={() => {
							saveNumber(
								titleLength,
								stored.titleLength,
								(value) => {
									return whole(value, 16, 240);
								},
								"titleLength",
							);
						}}
						inputMode="numeric"
						radius={4}
						classNames={inputNames}
					/>
				</Field>
				<Field
					label={t("settings.console.progressHold")}
					htmlFor="console-progress"
					hint={t("settings.console.progressHoldHint")}
				>
					<TextInput
						id="console-progress"
						value={progressHold}
						onChange={(event) => {
							setProgressHold(event.currentTarget.value);
						}}
						onBlur={() => {
							saveNumber(
								progressHold,
								stored.progressHoldSeconds ??
									defaultConsoleSettings.progressHoldSeconds,
								(value) => {
									return whole(value, 30, 3600);
								},
								"progressHoldSeconds",
							);
						}}
						inputMode="numeric"
						radius={4}
						classNames={inputNames}
					/>
				</Field>
				<Field label={t("settings.console.fontSize")} htmlFor="console-font">
					<TextInput
						id="console-font"
						value={fontSize}
						onChange={(event) => {
							setFontSize(event.currentTarget.value);
						}}
						onBlur={() => {
							saveNumber(
								fontSize,
								stored.fontSize,
								(value) => {
									return numberIn(value, 10, 18);
								},
								"fontSize",
							);
						}}
						inputMode="decimal"
						radius={4}
						classNames={inputNames}
					/>
				</Field>
				<Field label={t("settings.console.filter")} htmlFor="console-filter">
					<NativeSelect
						id="console-filter"
						value={filter}
						onChange={(event) => {
							const value = event.currentTarget.value;
							if (value === "both" || value === "info" || value === "errors") {
								setFilter(value);
								save({ filter: value });
							}
						}}
						radius={4}
						data={filters.map((value) => ({
							value,
							label: t(`console.${value}`),
						}))}
						classNames={inputNames}
					/>
				</Field>
				<Check
					label={t("settings.console.timestamps")}
					checked={showTimestamps}
					onChange={(value) => {
						setShowTimestamps(value);
						save({ showTimestamps: value });
					}}
				/>
				<Check
					label={t("settings.console.autoScroll")}
					checked={autoScroll}
					onChange={(value) => {
						setAutoScroll(value);
						save({ autoScroll: value });
					}}
				/>
				<Check
					label={t("settings.console.showErrors")}
					checked={showErrors}
					onChange={(value) => {
						setShowErrors(value);
						save({ showErrors: value });
					}}
				/>
				<Check
					label={t("settings.console.showStacks")}
					checked={showStacks}
					onChange={(value) => {
						setShowStacks(value);
						save({ showStacks: value });
					}}
				/>
				<Check
					label={t("settings.console.sourceFrontend")}
					checked={frontend}
					onChange={(value) => {
						setFrontend(value);
						save({ sources: { frontend: value } });
					}}
				/>
				<Check
					label={t("settings.console.sourceBackend")}
					checked={backend}
					onChange={(value) => {
						setBackend(value);
						save({ sources: { backend: value } });
					}}
				/>
				<Check
					label={t("settings.console.sourceProcess")}
					checked={process}
					onChange={(value) => {
						setProcess(value);
						save({ sources: { process: value } });
					}}
				/>
				{error ? <span className={classes.formError}>{error}</span> : null}
			</form>
		</section>
	);
};

const Field = ({
	label,
	htmlFor,
	hint,
	children,
}: {
	label: string;
	htmlFor: string;
	hint?: string;
	children: ReactNode;
}) => {
	return (
		<div className={classes.field}>
			<label className={classes.fieldLabel} htmlFor={htmlFor}>
				{label}
			</label>
			{children}
			{hint ? <span className={classes.hint}>{hint}</span> : null}
		</div>
	);
};

const Check = ({
	label,
	checked,
	onChange,
}: {
	label: string;
	checked: boolean;
	onChange: (value: boolean) => void;
}) => {
	return (
		<label className={classes.check}>
			<input
				className={check.input}
				type="checkbox"
				checked={checked}
				onChange={(event) => {
					onChange(event.currentTarget.checked);
				}}
			/>
			{label}
		</label>
	);
};

const whole = (value: string, min: number, max: number): number | null => {
	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
		return null;
	}
	return parsed;
};

const numberIn = (value: string, min: number, max: number): number | null => {
	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
		return null;
	}
	return parsed;
};
