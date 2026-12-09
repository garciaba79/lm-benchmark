import { NativeSelect, TextInput } from "@mantine/core";
import { type FormEvent, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
	SettingsStatus,
	ConsoleSettings as StoredConsole,
} from "shared/types";
import { saveSettings } from "../code/settingsStatus.ts";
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
	const [fontSize, setFontSize] = useState(String(stored.fontSize));
	const [filter, setFilter] = useState(stored.filter);
	const [showTimestamps, setShowTimestamps] = useState(stored.showTimestamps);
	const [autoScroll, setAutoScroll] = useState(stored.autoScroll);
	const [showErrors, setShowErrors] = useState(stored.showErrors);
	const [showStacks, setShowStacks] = useState(stored.showStacks);
	const [frontend, setFrontend] = useState(stored.sources.frontend);
	const [backend, setBackend] = useState(stored.sources.backend);
	const [process, setProcess] = useState(stored.sources.process);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		const consoleSettings = readForm({
			theme,
			height,
			keepLast,
			maxLength,
			titleLength,
			fontSize,
			filter,
			showTimestamps,
			autoScroll,
			showErrors,
			showStacks,
			frontend,
			backend,
			process,
		});
		if (!consoleSettings) {
			setError(t("settings.console.invalid"));
			return;
		}
		setBusy(true);
		setError("");
		void saveSettings({ console: consoleSettings })
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(
					saveError instanceof Error ? saveError.message : String(saveError),
				);
			})
			.finally(() => {
				setBusy(false);
			});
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
			<form className={classes.form} onSubmit={handleSubmit}>
				<Field label={t("settings.console.theme")} htmlFor="console-theme">
					<NativeSelect
						id="console-theme"
						value={theme}
						onChange={(event) => {
							const value = event.currentTarget.value;
							if (value === "dark" || value === "light" || value === "match") {
								setTheme(value);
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
					onChange={setShowTimestamps}
				/>
				<Check
					label={t("settings.console.autoScroll")}
					checked={autoScroll}
					onChange={setAutoScroll}
				/>
				<Check
					label={t("settings.console.showErrors")}
					checked={showErrors}
					onChange={setShowErrors}
				/>
				<Check
					label={t("settings.console.showStacks")}
					checked={showStacks}
					onChange={setShowStacks}
				/>
				<Check
					label={t("settings.console.sourceFrontend")}
					checked={frontend}
					onChange={setFrontend}
				/>
				<Check
					label={t("settings.console.sourceBackend")}
					checked={backend}
					onChange={setBackend}
				/>
				<Check
					label={t("settings.console.sourceProcess")}
					checked={process}
					onChange={setProcess}
				/>
				<div className={classes.actions}>
					<button className={classes.saveButton} type="submit" disabled={busy}>
						{busy ? t("settings.saving") : t("settings.save")}
					</button>
					{error ? <span className={classes.formError}>{error}</span> : null}
				</div>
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

const readForm = (input: {
	theme: StoredConsole["theme"];
	height: string;
	keepLast: string;
	maxLength: string;
	titleLength: string;
	fontSize: string;
	filter: StoredConsole["filter"];
	showTimestamps: boolean;
	autoScroll: boolean;
	showErrors: boolean;
	showStacks: boolean;
	frontend: boolean;
	backend: boolean;
	process: boolean;
}): StoredConsole | null => {
	const heightPx = whole(input.height, 160, 640);
	const keepLast = whole(input.keepLast, 1, 200);
	const maxLength = whole(input.maxLength, 40, 4000);
	const titleLength = whole(input.titleLength, 16, 240);
	const fontSize = numberIn(input.fontSize, 10, 18);
	if (
		heightPx === null ||
		keepLast === null ||
		maxLength === null ||
		titleLength === null ||
		fontSize === null
	) {
		return null;
	}
	return {
		theme: input.theme,
		heightPx,
		keepLast,
		maxLength,
		titleLength,
		fontSize,
		filter: input.filter,
		showTimestamps: input.showTimestamps,
		autoScroll: input.autoScroll,
		showErrors: input.showErrors,
		showStacks: input.showStacks,
		sources: {
			frontend: input.frontend,
			backend: input.backend,
			process: input.process,
		},
	};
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
