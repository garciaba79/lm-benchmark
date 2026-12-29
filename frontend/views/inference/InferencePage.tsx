import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { InferenceFieldsPayload, InferenceValue } from "shared/types";
import {
	deleteInferenceOverride,
	type InferenceOverrideRow,
	loadInferenceFields,
	loadInferenceOverrides,
} from "../../code/inferenceApi.ts";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useModelList } from "../../hooks/useModelList.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useScenarioList } from "../../hooks/useScenarioList.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { InferenceForm } from "./InferenceForm.tsx";
import { InferenceOverrides, type OverrideRow } from "./InferenceOverrides.tsx";
import classes from "./inference.module.css";
import { type SearchOption, SearchSelect } from "./SearchSelect.tsx";

export const InferencePage = () => {
	const { t } = useTranslation();
	const { status, error: statusError } = useSettingsStatus();
	const scenarios = useScenarioList("active");
	const models = useModelList("active");
	const running = useRunningJob();
	const dataReady = useDataReady();
	const [scenarioId, setScenarioId] = useState("");
	const [modelKey, setModelKey] = useState("");
	const [fields, setFields] = useState<InferenceFieldsPayload | null>(null);
	const [fieldsError, setFieldsError] = useState(false);
	const [fieldsLoading, setFieldsLoading] = useState(false);
	const [overrides, setOverrides] = useState<InferenceOverrideRow[] | null>(
		null,
	);
	const [overridesError, setOverridesError] = useState(false);
	const [saved, setSaved] = useState(false);
	const [epoch, setEpoch] = useState(0);
	const savedTimer = useRef<number | null>(null);

	const reloadOverrides = useCallback(async (): Promise<void> => {
		try {
			const rows = await loadInferenceOverrides();
			setOverrides(rows);
			setOverridesError(false);
		} catch {
			setOverridesError(true);
		}
	}, []);

	useEffect(() => {
		void reloadOverrides();
	}, [reloadOverrides]);

	useEffect(() => {
		if (!modelKey) {
			setFields(null);
			setFieldsError(false);
			setFieldsLoading(false);
			return;
		}
		let active = true;
		setFieldsLoading(true);
		loadInferenceFields(modelKey)
			.then((payload) => {
				if (!active) {
					return;
				}
				setFields(payload);
				setFieldsError(false);
			})
			.catch(() => {
				if (!active) {
					return;
				}
				setFields(null);
				setFieldsError(true);
			})
			.finally(() => {
				if (active) {
					setFieldsLoading(false);
				}
			});
		return () => {
			active = false;
		};
	}, [modelKey]);

	useEffect(() => {
		return () => {
			if (savedTimer.current !== null) {
				window.clearTimeout(savedTimer.current);
			}
		};
	}, []);

	const showSaved = useCallback((): void => {
		setSaved(true);
		if (savedTimer.current !== null) {
			window.clearTimeout(savedTimer.current);
		}
		savedTimer.current = window.setTimeout(() => {
			setSaved(false);
		}, 1400);
	}, []);

	const mongoDown = status !== null && status.mongodb.presence !== "configured";
	const dataDown =
		dataReady !== true ||
		statusError ||
		mongoDown ||
		scenarios.error !== null ||
		models.error !== null ||
		overridesError ||
		fieldsError;
	const reloadFields = useCallback((): void => {
		if (!modelKey) {
			return;
		}
		setFieldsLoading(true);
		loadInferenceFields(modelKey)
			.then((payload) => {
				setFields(payload);
				setFieldsError(false);
			})
			.catch(() => {
				setFields(null);
				setFieldsError(true);
			})
			.finally(() => {
				setFieldsLoading(false);
			});
	}, [modelKey]);
	useReloadWhenReady(dataReady, () => {
		void reloadOverrides();
		reloadFields();
	});
	const locked = running || dataDown;

	const scenarioOptions = useMemo((): SearchOption[] => {
		const rows = scenarios.payload?.scenarios ?? [];
		return rows
			.filter((item) => item.active)
			.map((item) => ({
				id: item.scenario,
				label: item.name || item.scenario,
			}))
			.sort((left, right) => left.label.localeCompare(right.label));
	}, [scenarios.payload]);

	const modelOptions = useMemo((): SearchOption[] => {
		const rows = models.payload?.models ?? [];
		return rows
			.filter((item) => item.active)
			.map((item) => ({
				id: item.key,
				label: item.displayName || item.key,
			}))
			.sort((left, right) => left.label.localeCompare(right.label));
	}, [models.payload]);

	const scenarioNames = useMemo(() => {
		return new Map(scenarioOptions.map((item) => [item.id, item.label]));
	}, [scenarioOptions]);

	const modelNames = useMemo(() => {
		return new Map(modelOptions.map((item) => [item.id, item.label]));
	}, [modelOptions]);

	const visibleOverrides = useMemo((): OverrideRow[] => {
		const rows = overrides ?? [];
		const visible: OverrideRow[] = [];
		for (const row of rows) {
			const scenarioName = scenarioNames.get(row.scenario);
			const modelName = modelNames.get(row.key);
			if (!scenarioName || !modelName) {
				continue;
			}
			visible.push({
				scenario: row.scenario,
				scenarioName,
				key: row.key,
				modelName,
				inference: row.inference,
			});
		}
		return visible;
	}, [overrides, scenarioNames, modelNames]);

	const stored = useMemo((): Record<string, InferenceValue> => {
		const row = overrides?.find((item) => {
			return item.scenario === scenarioId && item.key === modelKey;
		});
		return row?.inference ?? {};
	}, [overrides, scenarioId, modelKey]);

	const fieldSignature = fields
		? fields.fields
				.map(
					(field) => `${field.key}:${String(field.baseline)}:${field.source}`,
				)
				.join("|")
		: "";

	const pairReady = scenarioId !== "" && modelKey !== "";
	const showForm =
		pairReady && fields !== null && !fieldsLoading && overrides !== null;

	const handleSaved = (): void => {
		void reloadOverrides();
		showSaved();
	};

	const handleDelete = (scenario: string, model: string): void => {
		if (locked) {
			return;
		}
		void deleteInferenceOverride(scenario, model)
			.then(async () => {
				await reloadOverrides();
				setEpoch((current) => current + 1);
				showSaved();
			})
			.catch(() => {
				// The service records the console notification.
			});
	};

	const handleSelectRow = (scenario: string, model: string): void => {
		setScenarioId(scenario);
		setModelKey(model);
	};

	return (
		<div className={classes.page}>
			<div className={classes.header}>
				<div>
					<h1 className={classes.title}>{t("pages.inference.title")}</h1>
					<p className={classes.description}>
						{t("pages.inference.description")}
					</p>
				</div>
				<span
					className={
						saved ? `${classes.saved} ${classes.savedOn}` : classes.saved
					}
					aria-live="polite"
				>
					{t("pages.inference.saved")}
				</span>
			</div>
			{dataDown ? (
				<p className={classes.muted}>{t("pages.inference.dataDown")}</p>
			) : null}
			{running && !dataDown ? (
				<p className={classes.muted}>{t("pages.inference.locked")}</p>
			) : null}
			<div className={classes.pair}>
				<SearchSelect
					label={t("pages.inference.scenario")}
					placeholder={t("pages.inference.scenarioPlaceholder")}
					empty={t("pages.inference.noMatch")}
					value={scenarioId}
					options={scenarioOptions}
					onChange={setScenarioId}
				/>
				<SearchSelect
					label={t("pages.inference.model")}
					placeholder={t("pages.inference.modelPlaceholder")}
					empty={t("pages.inference.noMatch")}
					value={modelKey}
					options={modelOptions}
					onChange={setModelKey}
				/>
			</div>
			<p className={classes.note}>{t("pages.inference.note")}</p>
			{pairReady && fields && !fields.available ? (
				<p className={classes.muted}>{t("pages.inference.studioDown")}</p>
			) : null}
			{pairReady && fieldsLoading ? (
				<p className={classes.muted}>{t("pages.inference.loading")}</p>
			) : null}
			{showForm && fields ? (
				<InferenceForm
					key={`${scenarioId}:${modelKey}:${fieldSignature}:${epoch}`}
					scenario={scenarioId}
					model={modelKey}
					fields={fields.fields}
					stored={stored}
					locked={locked}
					onSaved={handleSaved}
					onFailed={() => {
						// The service records the console notification.
					}}
				/>
			) : null}
			<InferenceOverrides
				rows={visibleOverrides}
				ready={overrides !== null}
				selectedScenario={scenarioId}
				selectedModel={modelKey}
				locked={locked}
				onSelect={handleSelectRow}
				onDelete={handleDelete}
			/>
		</div>
	);
};
