import {
	NativeSelect,
	PasswordInput,
	TextInput,
	useMantineColorScheme,
} from "@mantine/core";
import { Monitor, Moon, Sun } from "lucide-react";
import {
	type ChangeEvent,
	type FormEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import type {
	EvaluationProviderId,
	PurgeScope,
	SettingsModelList,
	SettingsPresence,
	SettingsStatus,
} from "shared/types";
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

			{running ? (
				<p className={classes.note}>{t("settings.workflowBusy")}</p>
			) : null}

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
					<LmStudioForm status={status} onSaved={onSaved} locked={running} />
					<EvaluationForm status={status} onSaved={onSaved} locked={running} />
					<SummaryForm status={status} onSaved={onSaved} locked={running} />
					<BenchmarkForm status={status} onSaved={onSaved} locked={running} />
					<DeletionForm status={status} onSaved={onSaved} locked={running} />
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
	const [clearToken, setClearToken] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const tokenSet = status.lmStudio.tokenPresence === "configured";

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		if (locked) {
			return;
		}
		const body: {
			baseUrl: string;
			apiToken?: string;
			clearApiToken?: boolean;
		} = { baseUrl: url.trim() };
		if (clearToken) {
			body.clearApiToken = true;
		}
		if (token.trim()) {
			body.apiToken = token.trim();
		}
		setBusy(true);
		setError("");
		void saveSettings({ lmStudio: body })
			.then((next) => {
				setToken("");
				setClearToken(false);
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(errorText(saveError));
			})
			.finally(() => {
				setBusy(false);
			});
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
			<form onSubmit={handleSubmit}>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked}
				>
					<Field label={t("settings.lmStudio.url")} htmlFor="lm-studio-url">
						<TextInput
							id="lm-studio-url"
							value={url}
							onChange={(event) => {
								setUrl(event.currentTarget.value);
							}}
							spellCheck={false}
							radius={4}
							classNames={inputNames}
						/>
						<Presence
							presence={status.lmStudio.presence}
							label={
								status.lmStudio.presence === "configured"
									? t("settings.configured")
									: t("settings.invalid")
							}
						/>
					</Field>
					<Field
						label={t("settings.lmStudio.token")}
						htmlFor="lm-studio-token"
						hint={t("settings.lmStudio.tokenOptional")}
					>
						<PasswordInput
							id="lm-studio-token"
							value={token}
							onChange={(event) => {
								setToken(event.currentTarget.value);
								setClearToken(false);
							}}
							placeholder={
								tokenSet ? t("settings.leaveBlank") : t("settings.missing")
							}
							autoComplete="off"
							radius={4}
							classNames={inputNames}
						/>
						<Presence
							presence={status.lmStudio.tokenPresence}
							label={
								tokenSet ? t("settings.configured") : t("settings.missing")
							}
						/>
						{tokenSet ? (
							<label className={classes.check}>
								<input
									type="checkbox"
									checked={clearToken}
									onChange={(event) => {
										setClearToken(event.currentTarget.checked);
										if (event.currentTarget.checked) {
											setToken("");
										}
									}}
								/>
								{t("settings.clear")}
							</label>
						) : null}
					</Field>
					<SaveRow busy={busy} error={error} />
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
	const [clearKey, setClearKey] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const selected = status.providers.find((item) => item.id === provider);
	const cloud = provider !== "lm_studio";
	const keySet = selected?.presence === "configured";

	const handleProvider = (event: ChangeEvent<HTMLSelectElement>): void => {
		const next = event.currentTarget.value;
		if (!isProvider(next)) {
			return;
		}
		const row = status.providers.find((item) => item.id === next);
		setProvider(next);
		setModel(row?.model ?? "");
		setApiKey("");
		setClearKey(false);
		setError("");
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		if (locked) {
			return;
		}
		const batch = readPositiveInt(batchSize);
		const timeout = readPositive(timeoutSeconds);
		const tokens = readPositiveInt(maxTokens);
		if (batch === null || timeout === null || tokens === null) {
			setError(t("settings.invalidNumber"));
			return;
		}
		const evaluation = {
			provider,
			batchSize: batch,
			timeoutSeconds: timeout,
			maxTokens: tokens,
		};
		const body: Record<string, unknown> = { evaluation };
		if (provider === "lm_studio") {
			body.lmStudio = { evaluationModel: model.trim() };
		} else {
			const change: Record<string, unknown> = { model: model.trim() };
			if (clearKey) {
				change.clearApiKey = true;
			}
			if (apiKey.trim()) {
				change.apiKey = apiKey.trim();
			}
			body.providers = { [provider]: change };
		}
		setBusy(true);
		setError("");
		void saveSettings(body)
			.then((next) => {
				setApiKey("");
				setClearKey(false);
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(errorText(saveError));
			})
			.finally(() => {
				setBusy(false);
			});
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
			<form onSubmit={handleSubmit}>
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
					/>
					{cloud ? (
						<Field
							label={t("settings.evaluation.apiKey")}
							htmlFor="eval-api-key"
						>
							<PasswordInput
								id="eval-api-key"
								value={apiKey}
								onChange={(event) => {
									setApiKey(event.currentTarget.value);
									setClearKey(false);
								}}
								placeholder={
									keySet ? t("settings.leaveBlank") : t("settings.missing")
								}
								autoComplete="off"
								radius={4}
								classNames={inputNames}
							/>
							<Presence
								presence={keySet ? "configured" : "missing"}
								label={
									keySet ? t("settings.configured") : t("settings.missing")
								}
							/>
							{keySet ? (
								<label className={classes.check}>
									<input
										type="checkbox"
										checked={clearKey}
										onChange={(event) => {
											setClearKey(event.currentTarget.checked);
											if (event.currentTarget.checked) {
												setApiKey("");
											}
										}}
									/>
									{t("settings.clear")}
								</label>
							) : (
								<p className={classes.hint}>
									{t("settings.evaluation.keyMissing")}
								</p>
							)}
						</Field>
					) : null}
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
							inputMode="numeric"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<Field label={t("settings.evaluation.endpoint")}>
						<span className={classes.mono}>{selected?.endpoint ?? ""}</span>
					</Field>
					<SaveRow busy={busy} error={error} />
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
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		if (locked) {
			return;
		}
		setBusy(true);
		setError("");
		void saveSettings({ lmStudio: { summaryModel: model.trim() } })
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(errorText(saveError));
			})
			.finally(() => {
				setBusy(false);
			});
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
			<form onSubmit={handleSubmit}>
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
					/>
					<SaveRow busy={busy} error={error} />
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
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		if (locked) {
			return;
		}
		const chatTimeoutSeconds = readPositive(chatTimeout);
		const defaultContextLength = readPositiveInt(contextLength);
		const installedRamGb = readPositive(ram);
		const installedVramGb = readPositive(vram);
		const ramSpillThresholdPercent = readPercent(spill);
		if (
			chatTimeoutSeconds === null ||
			defaultContextLength === null ||
			installedRamGb === null ||
			installedVramGb === null ||
			ramSpillThresholdPercent === null
		) {
			setError(t("settings.invalidNumber"));
			return;
		}
		setBusy(true);
		setError("");
		void saveSettings({
			benchmark: {
				chatTimeoutSeconds,
				defaultContextLength,
				installedRamGb,
				installedVramGb,
				ramSpillThresholdPercent,
			},
		})
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(errorText(saveError));
			})
			.finally(() => {
				setBusy(false);
			});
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
			<form onSubmit={handleSubmit}>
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
							inputMode="decimal"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<SaveRow busy={busy} error={error} />
				</fieldset>
			</form>
		</section>
	);
};

const DeletionForm = ({
	status,
	onSaved,
	locked,
}: {
	status: SettingsStatus;
	onSaved: (next: SettingsStatus) => void;
	locked: boolean;
}) => {
	const { t } = useTranslation();
	const deletion = status.deletion;
	const [days, setDays] = useState(String(deletion.retentionDays));
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [confirm, setConfirm] = useState<PurgeScope | null>(null);
	const marked =
		deletion.markedCount === 0
			? t("settings.deletion.markedNone")
			: t("settings.deletion.marked", { count: deletion.markedCount });

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		if (locked) {
			return;
		}
		const retentionDays = readPositiveInt(days);
		if (retentionDays === null) {
			setError(t("settings.invalidNumber"));
			return;
		}
		setBusy(true);
		setError("");
		setNotice("");
		void saveSettings({ deletion: { retentionDays } })
			.then((next) => {
				onSaved(next);
			})
			.catch((saveError: unknown) => {
				setError(errorText(saveError));
			})
			.finally(() => {
				setBusy(false);
			});
	};

	const handlePurge = (): void => {
		if (!confirm || locked) {
			return;
		}
		const scope = confirm;
		setBusy(true);
		setError("");
		setNotice("");
		void purgeDeleted(scope)
			.then(async (result) => {
				setConfirm(null);
				setNotice(t("settings.deletion.removed", { count: result.removed }));
				onSaved(await loadSettingsStatus());
			})
			.catch((purgeError: unknown) => {
				setError(errorText(purgeError));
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
			<form onSubmit={handleSubmit}>
				<fieldset
					className={`${classes.form} ${classes.formFields}`}
					disabled={locked}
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
							inputMode="numeric"
							radius={4}
							classNames={inputNames}
						/>
					</Field>
					<p className={classes.sectionText}>{marked}</p>
					{notice ? <p className={classes.sectionText}>{notice}</p> : null}
					{confirm ? (
						<div className={classes.actions}>
							<p className={classes.sectionText}>
								{confirm === "all"
									? t("settings.deletion.confirmAll")
									: t("settings.deletion.confirmExpired")}
							</p>
							<button
								className={classes.saveButton}
								type="button"
								disabled={busy || locked}
								onClick={handlePurge}
							>
								{confirm === "all"
									? t("settings.deletion.purgeAll")
									: t("settings.deletion.purgeExpired")}
							</button>
							<button
								className={classes.saveButton}
								type="button"
								disabled={busy || locked}
								onClick={() => {
									setConfirm(null);
								}}
							>
								{t("settings.deletion.cancel")}
							</button>
						</div>
					) : (
						<div className={classes.actions}>
							<button
								className={classes.saveButton}
								type="button"
								disabled={busy || locked}
								onClick={() => {
									setConfirm("expired");
								}}
							>
								{t("settings.deletion.purgeExpired")}
							</button>
							<button
								className={classes.saveButton}
								type="button"
								disabled={busy || locked}
								onClick={() => {
									setConfirm("all");
								}}
							>
								{t("settings.deletion.purgeAll")}
							</button>
						</div>
					)}
					<SaveRow busy={busy} error={error} />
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
}: {
	id: string;
	label: string;
	provider: EvaluationProviderId;
	modelRole: "evaluation" | "summary";
	value: string;
	onChange: (value: string) => void;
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
						onChange(event.currentTarget.value);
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
	children,
}: {
	label: string;
	htmlFor?: string;
	hint?: string;
	children: ReactNode;
}) => {
	return (
		<div className={classes.field}>
			{htmlFor ? (
				<label className={classes.fieldLabel} htmlFor={htmlFor}>
					{label}
				</label>
			) : (
				<span className={classes.fieldLabel}>{label}</span>
			)}
			{children}
			{hint ? <span className={classes.hint}>{hint}</span> : null}
		</div>
	);
};

const SaveRow = ({ busy, error }: { busy: boolean; error: string }) => {
	const { t } = useTranslation();
	return (
		<div className={classes.actions}>
			<button className={classes.saveButton} type="submit" disabled={busy}>
				{busy ? t("settings.saving") : t("settings.save")}
			</button>
			{error ? <span className={classes.formError}>{error}</span> : null}
		</div>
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
