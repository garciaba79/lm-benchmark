import { NativeSelect, useMantineColorScheme } from "@mantine/core";
import { Monitor, Moon, Sun } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
	SettingsJudgeStatus,
	SettingsPresence,
	SettingsProviderStatus,
	SettingsStatus,
} from "shared/types";
import { useSettingsStatus } from "../hooks/useSettingsStatus.ts";
import { storeLanguage } from "../lib/i18n.ts";
import classes from "./SettingsPage.module.css";

const themeValues = ["light", "dark", "auto"] as const;

type ThemeValue = (typeof themeValues)[number];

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

export const SettingsPage = () => {
	const { t, i18n } = useTranslation();
	const { colorScheme, setColorScheme } = useMantineColorScheme();
	const { status, error } = useSettingsStatus();
	const [savedVisible, setSavedVisible] = useState(false);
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

	const handleThemeChange = (event: ChangeEvent<HTMLInputElement>): void => {
		const value = event.currentTarget.value;
		if (!isThemeValue(value)) {
			return;
		}
		setColorScheme(value);
		showSaved();
	};

	const handleLanguageChange = (
		event: ChangeEvent<HTMLSelectElement>,
	): void => {
		const value = event.currentTarget.value;
		if (value !== "en") {
			return;
		}
		storeLanguage(value);
		void i18n.changeLanguage(value);
		showSaved();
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
						classNames={{
							root: classes.languageControl,
							input: classes.languageInput,
						}}
					/>
				</div>
			</section>

			<EvaluationsSection status={status} error={error} />
			<EnvironmentSection status={status} error={error} />
		</div>
	);
};

const EvaluationsSection = ({
	status,
	error,
}: {
	status: SettingsStatus | null;
	error: boolean;
}) => {
	const { t } = useTranslation();

	return (
		<section className={classes.section} aria-labelledby="section-evaluations">
			<div>
				<h2 id="section-evaluations" className={classes.sectionTitle}>
					{t("settings.evaluations.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.evaluations.description")}
				</p>
			</div>
			{status ? (
				<JudgeFacts judge={status.judge} helperModel={status.helperModel} />
			) : (
				<p className={classes.note}>
					{error
						? t("settings.evaluations.unavailable")
						: t("settings.evaluations.loading")}
				</p>
			)}
		</section>
	);
};

const JudgeFacts = ({
	judge,
	helperModel,
}: {
	judge: SettingsJudgeStatus;
	helperModel: string;
}) => {
	const { t } = useTranslation();
	const endpointValue = judge.endpoint
		? judge.endpoint
		: t("settings.evaluations.endpointInvalid");
	const endpointDetail = judge.endpoint ? endpointCaption(judge, t) : undefined;

	return (
		<div className={classes.rows}>
			<Fact
				label={t("settings.evaluations.backend")}
				value={judge.backendLabel}
				plain
			/>
			<Fact label={t("settings.evaluations.model")} value={judge.model} />
			<Fact
				label={t("settings.evaluations.batchSize")}
				value={String(judge.batchSize)}
			/>
			<Fact
				label={t("settings.evaluations.timeout")}
				value={t("settings.evaluations.timeoutValue", {
					seconds: judge.timeoutSeconds,
				})}
				plain
			/>
			<Fact
				label={t("settings.evaluations.maxTokens")}
				value={String(judge.maxTokens)}
				detail={t("settings.evaluations.maxTokensNote")}
			/>
			<Fact
				label={t("settings.evaluations.endpoint")}
				value={endpointValue}
				detail={endpointDetail}
				plain={!judge.endpoint}
			/>
			<Fact label={t("settings.evaluations.helper")} value={helperModel} />
		</div>
	);
};

const endpointCaption = (
	judge: SettingsJudgeStatus,
	t: (key: string) => string,
): string => {
	if (judge.override === "invalid") {
		return t("settings.evaluations.endpointInvalid");
	}
	if (judge.endpointSource === "fixed" && judge.override === "set") {
		return t("settings.evaluations.endpointFixedOverride");
	}
	if (judge.endpointSource === "fixed") {
		return t("settings.evaluations.endpointFixed");
	}
	if (judge.endpointSource === "override") {
		return t("settings.evaluations.endpointOverride");
	}
	return t("settings.evaluations.endpointDefault");
};

const EnvironmentSection = ({
	status,
	error,
}: {
	status: SettingsStatus | null;
	error: boolean;
}) => {
	const { t } = useTranslation();

	return (
		<section className={classes.section} aria-labelledby="section-environment">
			<div>
				<h2 id="section-environment" className={classes.sectionTitle}>
					{t("settings.environment.title")}
				</h2>
				<p className={classes.sectionText}>
					{t("settings.environment.description")}
				</p>
			</div>
			{status ? (
				<EnvironmentFacts status={status} />
			) : (
				<p className={classes.note}>
					{error
						? t("settings.evaluations.unavailable")
						: t("settings.evaluations.loading")}
				</p>
			)}
		</section>
	);
};

const EnvironmentFacts = ({ status }: { status: SettingsStatus }) => {
	const { t } = useTranslation();
	const activeMissing = status.providers.some(
		(provider) => provider.active && provider.presence === "missing",
	);
	const lmStudioDetail =
		status.lmStudio.source === "environment"
			? t("settings.environment.fromEnvironment")
			: t("settings.environment.default");
	const mongoDetail = mongoCaption(status);

	return (
		<div>
			<div className={classes.rows}>
				{status.providers.map((provider) => (
					<ProviderRow key={provider.id} provider={provider} />
				))}
				<div className={classes.row}>
					<div className={classes.rowMain}>
						<span className={classes.rowLabel}>
							{t("settings.environment.lmStudio")}
						</span>
						<span className={classes.rowMeta}>{lmStudioDetail}</span>
					</div>
					{status.lmStudio.presence === "configured" ? (
						<span className={classes.mono}>{status.lmStudio.url}</span>
					) : (
						<Presence
							presence={status.lmStudio.presence}
							label={t("settings.environment.invalid")}
						/>
					)}
				</div>
				<div className={classes.row}>
					<span className={classes.rowLabel}>
						{t("settings.environment.token")}
					</span>
					<Presence
						presence={status.lmStudio.tokenPresence}
						label={
							status.lmStudio.tokenPresence === "configured"
								? t("settings.environment.configured")
								: t("settings.environment.notSet")
						}
					/>
				</div>
				<div className={classes.row}>
					<div className={classes.rowMain}>
						<span className={classes.rowLabel}>
							{t("settings.environment.mongodb")}
						</span>
						{mongoDetail ? (
							<span className={classes.rowMeta}>{mongoDetail}</span>
						) : null}
					</div>
					<Presence
						presence={status.mongodb.presence}
						label={
							status.mongodb.presence === "configured"
								? t("settings.environment.configured")
								: t("settings.environment.missing")
						}
					/>
				</div>
			</div>
			{activeMissing ? (
				<p className={classes.note}>
					{t("settings.environment.activeKeyMissing")}
				</p>
			) : null}
		</div>
	);
};

const mongoCaption = (status: SettingsStatus): string => {
	if (status.mongodb.presence !== "configured") {
		return "";
	}
	if (status.mongodb.host && status.mongodb.database) {
		return `${status.mongodb.host} · ${status.mongodb.database}`;
	}
	return status.mongodb.host || status.mongodb.database;
};

const ProviderRow = ({ provider }: { provider: SettingsProviderStatus }) => {
	const { t } = useTranslation();
	const label =
		provider.presence === "configured"
			? t("settings.environment.configured")
			: t("settings.environment.missing");
	const meta = provider.endpoint
		? `${provider.keyName} · ${provider.endpoint}`
		: provider.keyName;

	return (
		<div className={classes.row}>
			<div className={classes.rowMain}>
				<span className={classes.rowLabel}>{provider.label}</span>
				<span className={classes.rowMeta}>{meta}</span>
			</div>
			<div className={classes.rowValue}>
				{provider.active ? (
					<span className={classes.active}>
						{t("settings.environment.active")}
					</span>
				) : null}
				<Presence presence={provider.presence} label={label} />
			</div>
		</div>
	);
};

const Fact = ({
	label,
	value,
	detail,
	plain = false,
}: {
	label: string;
	value: string;
	detail?: string;
	plain?: boolean;
}) => {
	const valueClass = plain ? classes.statusText : classes.mono;
	return (
		<div className={classes.row}>
			<span className={classes.rowLabel}>{label}</span>
			<div className={classes.factValue}>
				<span className={valueClass}>{value}</span>
				{detail ? <span className={classes.rowMeta}>{detail}</span> : null}
			</div>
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
