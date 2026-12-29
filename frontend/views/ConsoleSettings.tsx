import { NativeSelect, Switch, TextInput } from "@mantine/core";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	consoleTimerLimits,
	defaultConsoleSettings,
	type SettingsStatus,
} from "shared/types";
import { reloadNotifications } from "../code/notificationReload.ts";
import { postNotification } from "../code/notificationsApi.ts";
import { messengerNotes } from "../code/serviceHealth.ts";
import { saveSettings } from "../code/settingsStatus.ts";
import helpStyles from "../components/HelpPopover.module.css";
import { HelpPopover } from "../components/HelpPopover.tsx";
import classes from "./SettingsPage.module.css";

const themes = ["dark", "light", "match"] as const;
const filters = ["both", "info", "errors"] as const;

const inputNames = {
	root: classes.languageControl,
	input: classes.languageInput,
};

const switchNames = {
	label: classes.switchLabel,
};

type TimerField =
	| "healthSeconds"
	| "notificationSeconds"
	| "jobCheckSeconds"
	| "jobWaitMs"
	| "logCheckMs";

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
	const [messenger, setMessenger] = useState(
		stored.messenger ?? defaultConsoleSettings.messenger,
	);
	const [healthSeconds, setHealthSeconds] = useState(
		String(stored.healthSeconds ?? defaultConsoleSettings.healthSeconds),
	);
	const [notificationSeconds, setNotificationSeconds] = useState(
		String(
			stored.notificationSeconds ?? defaultConsoleSettings.notificationSeconds,
		),
	);
	const [jobCheckSeconds, setJobCheckSeconds] = useState(
		String(stored.jobCheckSeconds ?? defaultConsoleSettings.jobCheckSeconds),
	);
	const [jobWaitMs, setJobWaitMs] = useState(
		String(stored.jobWaitMs ?? defaultConsoleSettings.jobWaitMs),
	);
	const [logCheckMs, setLogCheckMs] = useState(
		String(stored.logCheckMs ?? defaultConsoleSettings.logCheckMs),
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

	const saveMessenger = async (value: boolean): Promise<void> => {
		setError("");
		try {
			if (!value) {
				await postNotification({
					level: "warn",
					title: messengerNotes.off,
					source: messengerNotes.source,
				});
				await postNotification({
					level: "warn",
					title: messengerNotes.jobs,
					source: messengerNotes.source,
				});
				await reloadNotifications();
			}
			const next = await saveSettings({ console: { messenger: value } });
			onSaved(next);
			if (value) {
				await postNotification({
					level: "info",
					title: messengerNotes.on,
					source: messengerNotes.source,
				});
				await reloadNotifications();
			}
		} catch (saveError: unknown) {
			setMessenger(!value);
			setError(
				saveError instanceof Error ? saveError.message : String(saveError),
			);
		}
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
			| "progressHoldSeconds"
			| TimerField,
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
				<Switch
					label={t("settings.console.messenger")}
					checked={messenger}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setMessenger(value);
						void saveMessenger(value);
					}}
				/>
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
				<TimerInput
					id="console-health"
					label={t("settings.console.health")}
					help={t("settings.console.healthHelp")}
					value={healthSeconds}
					onValue={setHealthSeconds}
					onSave={() => {
						saveNumber(
							healthSeconds,
							stored.healthSeconds ?? defaultConsoleSettings.healthSeconds,
							(value) => {
								return whole(
									value,
									consoleTimerLimits.healthSeconds.min,
									consoleTimerLimits.healthSeconds.max,
								);
							},
							"healthSeconds",
						);
					}}
				/>
				<TimerInput
					id="console-notifications"
					label={t("settings.console.notifications")}
					help={t("settings.console.notificationsHelp")}
					value={notificationSeconds}
					onValue={setNotificationSeconds}
					onSave={() => {
						saveNumber(
							notificationSeconds,
							stored.notificationSeconds ??
								defaultConsoleSettings.notificationSeconds,
							(value) => {
								return whole(
									value,
									consoleTimerLimits.notificationSeconds.min,
									consoleTimerLimits.notificationSeconds.max,
								);
							},
							"notificationSeconds",
						);
					}}
				/>
				<TimerInput
					id="console-job-check"
					label={t("settings.console.jobCheck")}
					help={t("settings.console.jobCheckHelp")}
					value={jobCheckSeconds}
					onValue={setJobCheckSeconds}
					onSave={() => {
						saveNumber(
							jobCheckSeconds,
							stored.jobCheckSeconds ?? defaultConsoleSettings.jobCheckSeconds,
							(value) => {
								return whole(
									value,
									consoleTimerLimits.jobCheckSeconds.min,
									consoleTimerLimits.jobCheckSeconds.max,
								);
							},
							"jobCheckSeconds",
						);
					}}
				/>
				<TimerInput
					id="console-job-wait"
					label={t("settings.console.jobWait")}
					help={t("settings.console.jobWaitHelp")}
					value={jobWaitMs}
					onValue={setJobWaitMs}
					onSave={() => {
						saveNumber(
							jobWaitMs,
							stored.jobWaitMs ?? defaultConsoleSettings.jobWaitMs,
							(value) => {
								return whole(
									value,
									consoleTimerLimits.jobWaitMs.min,
									consoleTimerLimits.jobWaitMs.max,
								);
							},
							"jobWaitMs",
						);
					}}
				/>
				<TimerInput
					id="console-log-check"
					label={t("settings.console.logCheck")}
					help={t("settings.console.logCheckHelp")}
					value={logCheckMs}
					onValue={setLogCheckMs}
					onSave={() => {
						saveNumber(
							logCheckMs,
							stored.logCheckMs ?? defaultConsoleSettings.logCheckMs,
							(value) => {
								return whole(
									value,
									consoleTimerLimits.logCheckMs.min,
									consoleTimerLimits.logCheckMs.max,
								);
							},
							"logCheckMs",
						);
					}}
				/>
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
				<Switch
					label={t("settings.console.timestamps")}
					checked={showTimestamps}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setShowTimestamps(value);
						save({ showTimestamps: value });
					}}
				/>
				<Switch
					label={t("settings.console.autoScroll")}
					checked={autoScroll}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setAutoScroll(value);
						save({ autoScroll: value });
					}}
				/>
				<Switch
					label={t("settings.console.showErrors")}
					checked={showErrors}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setShowErrors(value);
						save({ showErrors: value });
					}}
				/>
				<Switch
					label={t("settings.console.showStacks")}
					checked={showStacks}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setShowStacks(value);
						save({ showStacks: value });
					}}
				/>
				<Switch
					label={t("settings.console.sourceFrontend")}
					checked={frontend}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setFrontend(value);
						save({ sources: { frontend: value } });
					}}
				/>
				<Switch
					label={t("settings.console.sourceBackend")}
					checked={backend}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setBackend(value);
						save({ sources: { backend: value } });
					}}
				/>
				<Switch
					label={t("settings.console.sourceProcess")}
					checked={process}
					classNames={switchNames}
					onChange={(event) => {
						const value = event.currentTarget.checked;
						setProcess(value);
						save({ sources: { process: value } });
					}}
				/>
				{error ? <span className={classes.formError}>{error}</span> : null}
			</form>
		</section>
	);
};

const TimerInput = ({
	id,
	label,
	help,
	value,
	onValue,
	onSave,
}: {
	id: string;
	label: string;
	help: string;
	value: string;
	onValue: (value: string) => void;
	onSave: () => void;
}) => {
	const { t } = useTranslation();
	return (
		<Field
			label={label}
			htmlFor={id}
			help={
				<HelpPopover
					label={t("settings.console.timerHelp", { name: label })}
					title={label}
					variant="shortcuts"
				>
					<p className={helpStyles.caption}>{help}</p>
				</HelpPopover>
			}
		>
			<TextInput
				id={id}
				value={value}
				onChange={(event) => {
					onValue(event.currentTarget.value);
				}}
				onBlur={onSave}
				inputMode="numeric"
				radius={4}
				classNames={inputNames}
			/>
		</Field>
	);
};

const Field = ({
	label,
	htmlFor,
	hint,
	help,
	children,
}: {
	label: string;
	htmlFor: string;
	hint?: string;
	help?: ReactNode;
	children: ReactNode;
}) => {
	return (
		<div className={classes.field}>
			<div className={classes.labelRow}>
				<label className={classes.fieldLabel} htmlFor={htmlFor}>
					{label}
				</label>
				{help}
			</div>
			{children}
			{hint ? <span className={classes.hint}>{hint}</span> : null}
		</div>
	);
};

const whole = (value: string, min: number, max: number): number | null => {
	const trimmed = value.trim();
	if (!trimmed) {
		return null;
	}
	const parsed = Number(trimmed);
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
