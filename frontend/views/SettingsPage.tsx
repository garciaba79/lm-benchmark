import {
	NativeSelect,
	PasswordInput,
	Switch,
	TextInput,
	useMantineColorScheme,
} from "@mantine/core";
import { Monitor, Moon, Sun } from "lucide-react";
import {
	type ChangeEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
	type EvaluationProviderId,
	type SettingsModelList,
	type SettingsPresence,
	type SettingsStatus,
	settingsNumberLimits,
} from "shared/types";
import { reportConsoleMessage } from "../code/consoleReport.ts";
import { removeInactiveModels } from "../code/modelsApi.ts";
import { purgeDeleted } from "../code/scenariosApi.ts";
import {
	loadSettingsModels,
	loadSettingsStatus,
	saveSettings,
} from "../code/settingsStatus.ts";
import { useRunningJob } from "../hooks/useRunningJob.ts";
import { useSettingsStatus } from "../hooks/useSettingsStatus.ts";
import { i18n } from "../lib/i18n.ts";
import { ConsoleSettingsForm } from "./ConsoleSettings.tsx";
import classes from "./SettingsPage.module.css";

const themeValues = ["light", "dark", "auto"] as const;

type ThemeValue = (typeof themeValues)[number];

const inputNames = {
	root: classes.languageControl,
	input: classes.languageInput,
};

const switchNames = {
	label: classes.switchLabel,
};

const isThemeValue = (value: string | undefined): value is ThemeValue => {
	if (!value) {
		return false;
	}
	for (const themeValue of themeValues) {
		if (themeValue === value) {
			return true;
		}
	}
	return false;
};

const dotClassName = (presence: SettingsPresence): string => {
	if (presence === "configured") {
		return classes.dotReady;
	}
	if (presence === "invalid") {
		return classes.dotError;
	}
	return classes.dotIdle;
};

const readPositive = (value: string): number | null => {
	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		return null;
	}
	return parsed;
};

const readPositiveInt = (value: string): number | null => {
	const parsed = readPositive(value);
	if (parsed === null || !Number.isInteger(parsed)) {
		return null;
	}
	return parsed;
};

const readWholeBetween = (
	value: string,
	min: number,
	max: number,
): number | null => {
	const parsed = Number(value.trim());
	if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
		return null;
	}
	return parsed;
};

const readRetentionDays = (value: string): number | null => {
	const trimmed = value.trim();
	if (!trimmed) {
		return 0;
	}
	const parsed = Number(trimmed);
	if (!Number.isInteger(parsed) || parsed < 0) {
		return null;
	}
	return parsed;
};

const reportSave = (
	work: Promise<SettingsStatus>,
	onSaved: (next: SettingsStatus) => void,
	setError: (value: string) => void,
	after?: (next: SettingsStatus) => void,
): void => {
	setError("");
	void work
		.then((next) => {
			after?.(next);
			onSaved(next);
		})
		.catch((saveError: unknown) => {
			setError(errorText(saveError));
		});
};

const readPercent = (value: string): number | null => {
	const parsed = readPositive(value);
	if (parsed === null || parsed > 100) {
		return null;
	}
	return parsed;
};

const errorText = (error: unknown): string => {
	return error instanceof Error ? error.message : "Save failed.";
};

export const SettingsPage = () => {
	const { t } = useTranslation();
	const { colorScheme, setColorScheme } = useMantineColorScheme();
	const { status, error, setStatus } = useSettingsStatus();
	const running = useRunningJob();
	const messengerOff = status?.console.messenger === false;
	const locked = running || messengerOff;
	const [savedVisible, setSavedVisible] = useState(false);
	const [appearanceError, setAppearanceError] = useState("");
	const savedTimer = useRef<number | null>(null);

	useEffect(() => {
		return () => {
			if (savedTimer.current !== null) {
				window.clearTimeout(savedTimer.current);
			}
		};
	}, []);

	const showSaved = (): void => {
		setSavedVisible(true);
		if (savedTimer.current !== null) {
			window.clearTimeout(savedTimer.current);
		}
		savedTimer.current = window.setTimeout(() => {
			setSavedVisible(false);
		}, 1400);
	};

	const onSaved = (next: SettingsStatus): void => {
		setStatus(next);
		showSaved();
	};

	const handleThemeChange = (event: ChangeEvent<HTMLInputElement>): void => {
		const value = event.currentTarget.value;
		if (!isThemeValue(value)) {
			return;
		}
		setColorScheme(value);
		setAppearanceError("");
		void saveSettings({ appearance: { colorMode: value } })
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setAppearanceError(errorText(saveError));
			});
	};

	const handleLanguageChange = (
		event: ChangeEvent<HTMLSelectElement>,
	): void => {
		const value = event.currentTarget.value;
		if (value !== "en") {
			return;
		}
		setAppearanceError("");
		void i18n.changeLanguage(value);
		void saveSettings({ language: value })
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setAppearanceError(errorText(saveError));
			});
	};

	const savedClass = savedVisible
		? `${classes.saved} ${classes.savedVisible}`
		: classes.saved;
	const themeChoices = [
		{ value: "light", label: t("settings.appearance.light"), icon: Sun },
		{ value: "dark", label: t("settings.appearance.dark"), icon: Moon },
		{ value: "auto", label: t("settings.appearance.system"), icon: Monitor },
	] as const;

	return (
		<div className={classes.page}>
			<div className={classes.header}>
				<div>
					<h1 className={classes.title}>{t("pages.settings.title")}</h1>
					<p className={classes.description}>
						{t("pages.settings.description")}
					</p>
				</div>
				<span className={savedClass} aria-live="polite">
					{savedVisible ? t("settings.saved") : ""}
				</span>
			</div>

			<section className={classes.section} aria-labelledby="section-appearance">
				<div>
					<h2 id="section-appearance" className={classes.sectionTitle}>
						{t("settings.appearance.title")}
					</h2>
					<p className={classes.sectionText}>
						{t("settings.appearance.description")}
					</p>
				</div>
				<div className={classes.field}>
					<span className={classes.fieldLabel} id="color-mode-label">
						{t("settings.appearance.theme")}
					</span>
					<div
						className={classes.themeGroup}
						role="radiogroup"
						aria-labelledby="color-mode-label"
					>
						{themeChoices.map((choice) => {
							const selected = colorScheme === choice.value;
							const optionClass = selected
								? `${classes.themeOption} ${classes.themeOptionActive}`
								: classes.themeOption;
							const Icon = choice.icon;
							return (
								<label key={choice.value} className={optionClass}>
									<input
										className={classes.themeInput}
										type="radio"
										name="color-mode"
										value={choice.value}
										checked={selected}
										onChange={handleThemeChange}
									/>
									<Icon size={14} strokeWidth={1.65} aria-hidden />
									{choice.label}
								</label>
							);
						})}
					</div>
					{appearanceError ? (
						<p className={classes.formError}>{appearanceError}</p>
					) : null}
				</div>
			</section>

			<section className={classes.section} aria-labelledby="section-language">
				<div>
					<h2 id="section-language" className={classes.sectionTitle}>
						{t("settings.language.title")}
					</h2>
					<p className={classes.sectionText}>
						{t("settings.language.description")}
					</p>
				</div>
				<div className={classes.field}>
					<label className={classes.fieldLabel} htmlFor="interface-language">
						{t("settings.language.label")}
					</label>
					<NativeSelect
						id="interface-language"
						value="en"
						onChange={handleLanguageChange}
						radius={4}
						data={[{ value: "en", label: t("settings.language.english") }]}
						classNames={inputNames}
					/>
				</div>
			</section>

			{status ? (
				<>
					<ConsoleSettingsForm status={status} onSaved={onSaved} />
					<LmStudioForm status={status} onSaved={onSaved} locked={locked} />
					<EvaluationForm status={status} onSaved={onSaved} locked={locked} />
					<SummaryForm status={status} onSaved={onSaved} locked={locked} />
					<BenchmarkForm status={status} onSaved={onSaved} locked={locked} />
					<DeletionForm
						status={status}
						onSaved={onSaved}
						onRefresh={setStatus}
						locked={locked}
					/>
					<MongoSection status={status} />
				</>
			) : (
				<p className={classes.note}>
					{error ? t("settings.unavailable") : t("settings.loading")}
				</p>
			)}
		</div>
	);
};

const LmStudioForm = ({
	status,
	onSaved,
	locked,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
	locked: boolean;
}) => {
	const { t } = useTranslation();
	const [url, setUrl] = useState(status.lmStudio.url);
	const [token, setToken] = useState("");
	const [error, setError] = useState("");
	const tokenSet = status.lmStudio.tokenPresence === "configured";

	const saveUrl = (): void => {
		if (locked) {
			return;
		}
		const next = url.trim();
		if (next === status.lmStudio.url) {
			return;
		}
		reportSave(
			saveSettings({ lmStudio: { baseUrl: next } }),
			onSaved,
			setError,
		);
	};

	const saveToken = (): void => {
		if (locked) {
			return;
		}
		const next = token.trim();
		if (!next) {
			return;
		}
		reportSave(
			saveSettings({ lmStudio: { apiToken: next } }),
			onSaved,
			setError,
			() => {
				setToken("");
			},
		);
	};

	const handleClearToken = (): void => {
		setToken("");
		if (locked) {
			return;
		}
		reportSave(
			saveSettings({ lmStudio: { clearApiToken: true } }),
			onSaved,
			setError,
		);
	};

	return (
		<section className={classes.section} aria-labelledby="section-lm-studio">
			<div>
				<h2 id="section-lm-studio" className={classes.sectionTitle}>
					{t("settings.lmStudio.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.lmStudio.description")}
				</p>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
				}}
			>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked}
				>
					<Field
						label={t("settings.lmStudio.url")}
						htmlFor="lm-studio-url"
						aside={
							<Presence
								presence={status.lmStudio.presence}
								label={
									status.lmStudio.presence === "configured"
										? t("settings.configured")
										: t("settings.invalid")
								}
							/>
						}
					>
						<TextInput
							id="lm-studio-url"
							value={url}
							onChange={(event) => {
								setUrl(event.currentTarget.value);
							}}
							onBlur={saveUrl}
							spellCheck={false}
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<SecretField
						id="lm-studio-token"
						label={t("settings.lmStudio.token")}
						value={token}
						placeholder={t("settings.leaveBlank")}
						presence={status.lmStudio.tokenPresence}
						presenceLabel={
							tokenSet ? t("settings.configured") : t("settings.missing")
						}
						hint={t("settings.lmStudio.tokenOptional")}
						clearLabel={t("settings.clearToken")}
						onChange={setToken}
						onBlur={saveToken}
						onClear={handleClearToken}
					/>
					{error ? <span className={classes.formError}>{error}</span> : null}
				</fieldset>
			</form>
		</section>
	);
};

const EvaluationForm = ({
	status,
	onSaved,
	locked,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
	locked: boolean;
}) => {
	const { t } = useTranslation();
	const [provider, setProvider] = useState(status.evaluation.providerId);
	const [model, setModel] = useState(status.evaluation.model);
	const [batchSize, setBatchSize] = useState(
		String(status.evaluation.batchSize),
	);
	const [timeoutSeconds, setTimeoutSeconds] = useState(
		String(status.evaluation.timeoutSeconds),
	);
	const [maxTokens, setMaxTokens] = useState(
		String(status.evaluation.maxTokens),
	);
	const [apiKey, setApiKey] = useState("");
	const [error, setError] = useState("");
	const selected = status.providers.find((item) => item.id === provider);
	const studio = provider === "lm_studio";
	const keySet = studio
		? status.lmStudio.tokenPresence === "configured"
		: selected?.presence === "configured";

	const handleProvider = (event: ChangeEvent<HTMLSelectElement>): void => {
		const next = event.currentTarget.value;
		if (!isProvider(next) || locked) {
			return;
		}
		const row = status.providers.find((item) => item.id === next);
		setProvider(next);
		setModel(row?.model ?? "");
		setApiKey("");
		reportSave(
			saveSettings({ evaluation: { provider: next } }),
			onSaved,
			setError,
		);
	};

	const saveModel = (value: string): void => {
		if (locked) {
			return;
		}
		const trimmed = value.trim();
		if (provider === "lm_studio") {
			if (trimmed === status.lmStudio.evaluationModel) {
				return;
			}
			reportSave(
				saveSettings({ lmStudio: { evaluationModel: trimmed } }),
				onSaved,
				setError,
			);
			return;
		}
		const stored = selected?.model ?? "";
		if (trimmed === stored) {
			return;
		}
		reportSave(
			saveSettings({ providers: { [provider]: { model: trimmed } } }),
			onSaved,
			setError,
		);
	};

	const saveKey = (): void => {
		if (locked) {
			return;
		}
		const next = apiKey.trim();
		if (!next) {
			return;
		}
		const body = studio
			? { lmStudio: { apiToken: next } }
			: { providers: { [provider]: { apiKey: next } } };
		reportSave(saveSettings(body), onSaved, setError, () => {
			setApiKey("");
		});
	};

	const handleClearKey = (): void => {
		setApiKey("");
		if (locked) {
			return;
		}
		const body = studio
			? { lmStudio: { clearApiToken: true } }
			: { providers: { [provider]: { clearApiKey: true } } };
		reportSave(saveSettings(body), onSaved, setError);
	};

	const saveNumber = (
		raw: string,
		current: number,
		read: (value: string) => number | null,
		field: "batchSize" | "timeoutSeconds" | "maxTokens",
		invalid = t("settings.invalidNumber"),
	): void => {
		if (locked) {
			return;
		}
		const parsed = read(raw);
		if (parsed === null) {
			setError(invalid);
			return;
		}
		if (parsed === current) {
			setError("");
			return;
		}
		reportSave(
			saveSettings({ evaluation: { [field]: parsed } }),
			onSaved,
			setError,
		);
	};

	return (
		<section className={classes.section} aria-labelledby="section-evaluation">
			<div>
				<h2 id="section-evaluation" className={classes.sectionTitle}>
					{t("settings.evaluation.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.evaluation.description")}
				</p>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
				}}
			>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked}
				>
					<Field
						label={t("settings.evaluation.provider")}
						htmlFor="eval-provider"
					>
						<NativeSelect
							id="eval-provider"
							value={provider}
							onChange={handleProvider}
							radius={4}
							data={status.providers.map((item) => ({
								value: item.id,
								label: item.label,
							}))}
							classNames={inputNames}
						/>
					</Field>
					<ModelField
						key={`${provider}-evaluation`}
						id="eval-model"
						label={t("settings.evaluation.model")}
						provider={provider}
						modelRole="evaluation"
						value={model}
						onChange={setModel}
						onCommit={saveModel}
					/>
					<SecretField
						id="eval-api-key"
						label={t("settings.evaluation.apiKey")}
						value={apiKey}
						placeholder={t("settings.leaveBlank")}
						presence={keySet ? "configured" : "missing"}
						presenceLabel={
							keySet ? t("settings.configured") : t("settings.missing")
						}
						hint={studio ? t("settings.lmStudio.tokenOptional") : undefined}
						clearLabel={t("settings.clearToken")}
						onChange={setApiKey}
						onBlur={saveKey}
						onClear={handleClearKey}
					/>
					<Field
						label={t("settings.evaluation.batchSize")}
						htmlFor="eval-batch"
					>
						<TextInput
							id="eval-batch"
							value={batchSize}
							onChange={(event) => {
								setBatchSize(event.currentTarget.value);
							}}
							onBlur={() => {
								saveNumber(
									batchSize,
									status.evaluation.batchSize,
									(value) =>
										readWholeBetween(
											value,
											settingsNumberLimits.batchSize.min,
											settingsNumberLimits.batchSize.max,
										),
									"batchSize",
									t("settings.batchSizeRange"),
								);
							}}
							inputMode="numeric"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field
						label={t("settings.evaluation.timeout")}
						htmlFor="eval-timeout"
						hint={t("settings.evaluation.timeoutUnit")}
					>
						<TextInput
							id="eval-timeout"
							value={timeoutSeconds}
							onChange={(event) => {
								setTimeoutSeconds(event.currentTarget.value);
							}}
							onBlur={() => {
								saveNumber(
									timeoutSeconds,
									status.evaluation.timeoutSeconds,
									(value) =>
										readWholeBetween(
											value,
											settingsNumberLimits.timeoutSeconds.min,
											settingsNumberLimits.timeoutSeconds.max,
										),
									"timeoutSeconds",
									t("settings.timeoutRange"),
								);
							}}
							inputMode="decimal"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field
						label={t("settings.evaluation.maxTokens")}
						htmlFor="eval-max-tokens"
						hint={t("settings.evaluation.maxTokensNote")}
					>
						<TextInput
							id="eval-max-tokens"
							value={maxTokens}
							onChange={(event) => {
								setMaxTokens(event.currentTarget.value);
							}}
							onBlur={() => {
								saveNumber(
									maxTokens,
									status.evaluation.maxTokens,
									(value) =>
										readWholeBetween(
											value,
											settingsNumberLimits.maxTokens.min,
											settingsNumberLimits.maxTokens.max,
										),
									"maxTokens",
									t("settings.maxTokensRange"),
								);
							}}
							inputMode="numeric"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field label={t("settings.evaluation.endpoint")}>
						<span className={classes.mono}>{selected?.endpoint ?? ""}</span>
					</Field>
					{error ? <span className={classes.formError}>{error}</span> : null}
				</fieldset>
			</form>
		</section>
	);
};

const SummaryForm = ({
	status,
	onSaved,
	locked,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
	locked: boolean;
}) => {
	const { t } = useTranslation();
	const [model, setModel] = useState(status.lmStudio.summaryModel);
	const [error, setError] = useState("");

	const saveModel = (value: string): void => {
		if (locked) {
			return;
		}
		const trimmed = value.trim();
		if (trimmed === status.lmStudio.summaryModel) {
			return;
		}
		reportSave(
			saveSettings({ lmStudio: { summaryModel: trimmed } }),
			onSaved,
			setError,
		);
	};

	return (
		<section className={classes.section} aria-labelledby="section-summary">
			<div>
				<h2 id="section-summary" className={classes.sectionTitle}>
					{t("settings.summary.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.summary.description")}
				</p>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
				}}
			>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked}
				>
					<ModelField
						key="lm_studio-summary"
						id="summary-model"
						label={t("settings.summary.model")}
						provider="lm_studio"
						modelRole="summary"
						value={model}
						onChange={setModel}
						onCommit={saveModel}
					/>
					{error ? <span className={classes.formError}>{error}</span> : null}
				</fieldset>
			</form>
		</section>
	);
};

const BenchmarkForm = ({
	status,
	onSaved,
	locked,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
	locked: boolean;
}) => {
	const { t } = useTranslation();
	const benchmark = status.benchmark;
	const [chatTimeout, setChatTimeout] = useState(
		String(benchmark.chatTimeoutSeconds),
	);
	const [contextLength, setContextLength] = useState(
		String(benchmark.defaultContextLength),
	);
	const [ram, setRam] = useState(String(benchmark.installedRamGb));
	const [vram, setVram] = useState(String(benchmark.installedVramGb));
	const [spill, setSpill] = useState(
		String(benchmark.ramSpillThresholdPercent),
	);
	const [error, setError] = useState("");

	const saveBenchmark = (
		raw: string,
		current: number,
		read: (value: string) => number | null,
		field:
			| "chatTimeoutSeconds"
			| "defaultContextLength"
			| "installedRamGb"
			| "installedVramGb"
			| "ramSpillThresholdPercent",
		invalid = t("settings.invalidNumber"),
	): void => {
		if (locked) {
			return;
		}
		const parsed = read(raw);
		if (parsed === null) {
			setError(invalid);
			return;
		}
		if (parsed === current) {
			setError("");
			return;
		}
		reportSave(
			saveSettings({ benchmark: { [field]: parsed } }),
			onSaved,
			setError,
		);
	};

	const handleShowDryRun = (value: boolean): void => {
		if (locked) {
			return;
		}
		reportSave(
			saveSettings({ benchmark: { showDryRun: value } }),
			onSaved,
			setError,
		);
	};

	return (
		<section className={classes.section} aria-labelledby="section-benchmark">
			<div>
				<h2 id="section-benchmark" className={classes.sectionTitle}>
					{t("settings.benchmark.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.benchmark.description")}
				</p>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
				}}
			>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked}
				>
					<Field
						label={t("settings.benchmark.chatTimeout")}
						htmlFor="bench-timeout"
						hint={t("settings.benchmark.chatTimeoutNote")}
					>
						<TextInput
							id="bench-timeout"
							value={chatTimeout}
							onChange={(event) => {
								setChatTimeout(event.currentTarget.value);
							}}
							onBlur={() => {
								saveBenchmark(
									chatTimeout,
									benchmark.chatTimeoutSeconds,
									(value) =>
										readWholeBetween(
											value,
											settingsNumberLimits.chatTimeoutSeconds.min,
											settingsNumberLimits.chatTimeoutSeconds.max,
										),
									"chatTimeoutSeconds",
									t("settings.chatTimeoutRange"),
								);
							}}
							inputMode="decimal"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field
						label={t("settings.benchmark.context")}
						htmlFor="bench-context"
					>
						<TextInput
							id="bench-context"
							value={contextLength}
							onChange={(event) => {
								setContextLength(event.currentTarget.value);
							}}
							onBlur={() => {
								saveBenchmark(
									contextLength,
									benchmark.defaultContextLength,
									readPositiveInt,
									"defaultContextLength",
								);
							}}
							inputMode="numeric"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field label={t("settings.benchmark.ram")} htmlFor="bench-ram">
						<TextInput
							id="bench-ram"
							value={ram}
							onChange={(event) => {
								setRam(event.currentTarget.value);
							}}
							onBlur={() => {
								saveBenchmark(
									ram,
									benchmark.installedRamGb,
									readPositive,
									"installedRamGb",
								);
							}}
							inputMode="decimal"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field label={t("settings.benchmark.vram")} htmlFor="bench-vram">
						<TextInput
							id="bench-vram"
							value={vram}
							onChange={(event) => {
								setVram(event.currentTarget.value);
							}}
							onBlur={() => {
								saveBenchmark(
									vram,
									benchmark.installedVramGb,
									readPositive,
									"installedVramGb",
								);
							}}
							inputMode="decimal"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field
						label={t("settings.benchmark.spill")}
						htmlFor="bench-spill"
						hint={t("settings.benchmark.spillNote")}
					>
						<TextInput
							id="bench-spill"
							value={spill}
							onChange={(event) => {
								setSpill(event.currentTarget.value);
							}}
							onBlur={() => {
								saveBenchmark(
									spill,
									benchmark.ramSpillThresholdPercent,
									readPercent,
									"ramSpillThresholdPercent",
								);
							}}
							inputMode="decimal"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<div className={classes.field}>
						<Switch
							label={t("settings.benchmark.showDryRun")}
							checked={benchmark.showDryRun}
							disabled={locked}
							classNames={switchNames}
							onChange={(event) => {
								handleShowDryRun(event.currentTarget.checked);
							}}
						/>
						<span className={classes.hint}>
							{t("settings.benchmark.showDryRunNote")}
						</span>
					</div>
					{error ? <span className={classes.formError}>{error}</span> : null}
				</fieldset>
			</form>
		</section>
	);
};

const DeletionForm = ({
	status,
	onSaved,
	onRefresh,
	locked,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
	onRefresh: (next: SettingsStatus) => void;
	locked: boolean;
}) => {
	const { t } = useTranslation();
	const deletion = status.deletion;
	const [days, setDays] = useState(String(deletion.retentionDays));
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const marked =
		deletion.markedCount === 0
			? t("settings.deletion.markedNone")
			: t("settings.deletion.marked", { count: deletion.markedCount });

	const saveDays = (): void => {
		if (locked) {
			return;
		}
		const retentionDays = readRetentionDays(days);
		if (retentionDays === null) {
			setError(t("settings.invalidDays"));
			return;
		}
		if (retentionDays === deletion.retentionDays) {
			setError("");
			return;
		}
		reportSave(
			saveSettings({ deletion: { retentionDays } }),
			onSaved,
			setError,
		);
	};

	const handleRemove = (action: "scenarios" | "models"): void => {
		if (locked || busy) {
			return;
		}
		setBusy(true);
		setError("");
		const request =
			action === "scenarios" ? purgeDeleted("all") : removeInactiveModels();
		void request
			.then(async (result) => {
				const label =
					action === "scenarios"
						? t("settings.deletion.removedScenarios", {
								count: result.removed,
							})
						: t("settings.deletion.removedModels", { count: result.removed });
				reportConsoleMessage({
					id: crypto.randomUUID(),
					timestamp: new Date().toISOString(),
					level: "info",
					source: "frontend",
					kind: "text",
					text: label,
				});
				onRefresh(await loadSettingsStatus());
			})
			.catch((removeError: unknown) => {
				setError(errorText(removeError));
			})
			.finally(() => {
				setBusy(false);
			});
	};

	return (
		<section className={classes.section} aria-labelledby="section-deletion">
			<div>
				<h2 id="section-deletion" className={classes.sectionTitle}>
					{t("settings.deletion.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.deletion.description")}
				</p>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
				}}
			>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked || busy}
				>
					<Field
						label={t("settings.deletion.retention")}
						htmlFor="deletion-retention"
						hint={t("settings.deletion.retentionNote")}
					>
						<TextInput
							id="deletion-retention"
							value={days}
							onChange={(event) => {
								setDays(event.currentTarget.value);
							}}
							onBlur={saveDays}
							inputMode="numeric"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<p className={classes.sectionText}>{marked}</p>
					<div className={classes.stack}>
						<button
							className={classes.saveButton}
							type="button"
							disabled={busy || locked}
							onClick={() => {
								handleRemove("scenarios");
							}}
						>
							{t("settings.deletion.removeScenarios")}
						</button>
						<button
							className={classes.saveButton}
							type="button"
							disabled={busy || locked}
							onClick={() => {
								handleRemove("models");
							}}
						>
							{t("settings.deletion.removeModels")}
						</button>
					</div>
					{error ? <span className={classes.formError}>{error}</span> : null}
				</fieldset>
			</form>
		</section>
	);
};

const MongoSection = ({ status }: { status: SettingsStatus }) => {
	const { t } = useTranslation();
	const configured = status.mongodb.presence === "configured";

	return (
		<section className={classes.section} aria-labelledby="section-mongodb">
			<div>
				<h2 id="section-mongodb" className={classes.sectionTitle}>
					{t("settings.mongodb.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.mongodb.description")}
				</p>
			</div>
			<div className={classes.rows}>
				<div className={classes.row}>
					<span className={classes.rowLabel}>{t("settings.mongodb.host")}</span>
					<span className={classes.mono}>{status.mongodb.host}</span>
				</div>
				<div className={classes.row}>
					<span className={classes.rowLabel}>
						{t("settings.mongodb.database")}
					</span>
					<span className={classes.mono}>{status.mongodb.database}</span>
				</div>
				<div className={classes.row}>
					<span className={classes.rowLabel}>
						{t("settings.mongodb.title")}
					</span>
					<Presence
						presence={status.mongodb.presence}
						label={
							configured ? t("settings.configured") : t("settings.missing")
						}
					/>
				</div>
			</div>
		</section>
	);
};

const ModelField = ({
	id,
	label,
	provider,
	modelRole,
	value,
	onChange,
	onCommit,
}: {
	id: string;
	label: string;
	provider: EvaluationProviderId;
	modelRole: "evaluation" | "summary";
	value: string;
	onChange: (value: string) => void;
	onCommit?: (value: string) => void;
}) => {
	const { t } = useTranslation();
	const [list, setList] = useState<SettingsModelList | null>(null);
	const [failed, setFailed] = useState(false);
	const [loading, setLoading] = useState(false);
	const requestId = useRef(0);

	useEffect(() => {
		return () => {
			requestId.current += 1;
		};
	}, []);

	const load = (): void => {
		if (list || failed || loading) {
			return;
		}
		const ticket = requestId.current;
		setLoading(true);
		void loadSettingsModels(provider, modelRole)
			.then((next) => {
				if (ticket !== requestId.current) {
					return;
				}
				setList(next);
				if (!value && next.selected) {
					onChange(next.selected);
				}
			})
			.catch(() => {
				if (ticket !== requestId.current) {
					return;
				}
				setFailed(true);
			})
			.finally(() => {
				if (ticket === requestId.current) {
					setLoading(false);
				}
			});
	};

	const options = list?.models ?? [];
	const ids = options.map((item) => item.id);
	const choices = value && !ids.includes(value) ? [value, ...ids] : ids;
	const showSelect = choices.length > 0 && !failed;
	const hint = list?.suggested
		? t("settings.suggested", { model: list.suggested })
		: loading
			? t("settings.modelsLoading")
			: failed || (list && options.length === 0)
				? t("settings.modelsEmpty")
				: undefined;

	return (
		<Field label={label} htmlFor={id} hint={hint}>
			{showSelect ? (
				<NativeSelect
					id={id}
					value={value}
					onFocus={load}
					onChange={(event) => {
						const next = event.currentTarget.value;
						onChange(next);
						onCommit?.(next);
					}}
					radius={4}
					data={choices.map((item) => ({ value: item, label: item }))}
					classNames={inputNames}
				/>
			) : (
				<TextInput
					id={id}
					value={value}
					onFocus={load}
					onChange={(event) => {
						onChange(event.currentTarget.value);
					}}
					onBlur={() => {
						onCommit?.(value);
					}}
					spellCheck={false}
					radius={4}
					classNames={inputNames}
				/>
			)}
		</Field>
	);
};

const isProvider = (value: string): value is EvaluationProviderId => {
	return (
		value === "grok_api" ||
		value === "openai" ||
		value === "gemini" ||
		value === "anthropic" ||
		value === "lm_studio"
	);
};

const Field = ({
	label,
	htmlFor,
	hint,
	aside,
	children,
}: {
	label: string;
	htmlFor?: string;
	hint?: string;
	aside?: ReactNode;
	children: ReactNode;
}) => {
	const labelNode = htmlFor ? (
		<label className={classes.fieldLabel} htmlFor={htmlFor}>
			{label}
		</label>
	) : (
		<span className={classes.fieldLabel}>{label}</span>
	);
	return (
		<div className={classes.field}>
			<div className={classes.labelRow}>
				{labelNode}
				{aside}
			</div>
			{children}
			{hint ? <span className={classes.hint}>{hint}</span> : null}
		</div>
	);
};

const SecretField = ({
	id,
	label,
	value,
	placeholder,
	presence,
	presenceLabel,
	hint,
	clearLabel,
	onChange,
	onBlur,
	onClear,
}: {
	id: string;
	label: string;
	value: string;
	placeholder: string;
	presence: SettingsPresence;
	presenceLabel: string;
	hint?: string;
	clearLabel: string;
	onChange: (value: string) => void;
	onBlur: () => void;
	onClear: () => void;
}) => {
	return (
		<Field
			label={label}
			htmlFor={id}
			hint={hint}
			aside={<Presence presence={presence} label={presenceLabel} />}
		>
			<PasswordInput
				id={id}
				value={value}
				onChange={(event) => {
					onChange(event.currentTarget.value);
				}}
				onBlur={onBlur}
				placeholder={placeholder}
				autoComplete="off"
				radius={4}
				classNames={inputNames}
			/>
			<button
				className={classes.clearLink}
				type="button"
				onMouseDown={(event) => {
					event.preventDefault();
				}}
				onClick={onClear}
			>
				{clearLabel}
			</button>
		</Field>
	);
};

const Presence = ({
	presence,
	label,
}: {
	presence: SettingsPresence;
	label: string;
}) => {
	const textClass =
		presence === "configured"
			? classes.statusText
			: `${classes.statusText} ${classes.statusMuted}`;
	return (
		<span className={classes.rowValue}>
			<span
				className={`${classes.dot} ${dotClassName(presence)}`}
				aria-hidden
			/>
			<span className={textClass}>{label}</span>
		</span>
	);
};
