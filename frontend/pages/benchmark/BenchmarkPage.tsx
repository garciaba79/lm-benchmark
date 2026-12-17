import { Play, Search, SlidersHorizontal } from "lucide-react";
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { startBenchmarkJob } from "../../code/benchmarkApi.ts";
import { waitUntilJobEnds } from "../../code/modelsApi.ts";
import { useBenchmarkCatalog } from "../../hooks/useBenchmarkCatalog.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { BenchmarkModelList } from "./BenchmarkModelList.tsx";
import { BenchmarkScenarioTable } from "./BenchmarkScenarioTable.tsx";
import classes from "./benchmark.module.css";
import {
	type BenchmarkMode,
	readBenchmarkView,
	writeBenchmarkView,
} from "./benchmarkState.ts";
import {
	addVisible,
	removeVisible,
	sameIds,
	selectionLabel,
	toggleId,
} from "./formatRun.ts";

type PendingJob = "run" | "dry";

export const BenchmarkPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const stored = readBenchmarkView();
	const { catalog, error, loading, reload } = useBenchmarkCatalog();
	const running = useRunningJob();
	const { status } = useSettingsStatus();
	const showDryRun = status?.benchmark.showDryRun === true;
	const [mode, setMode] = useState<BenchmarkMode>(stored.mode);
	const [scenarioQuery, setScenarioQuery] = useState(stored.scenarioQuery);
	const [modelQuery, setModelQuery] = useState(stored.modelQuery);
	const [scenarioIds, setScenarioIds] = useState(stored.scenarioIds);
	const [modelKeys, setModelKeys] = useState(stored.modelKeys);
	const [pending, setPending] = useState<PendingJob | null>(null);
	const [jobError, setJobError] = useState<string | null>(null);
	const [now, setNow] = useState(() => Date.now());
	const mounted = useRef(true);
	const pendingKind = useRef<PendingJob | null>(null);
	const wasRunning = useRef(false);

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);

	useEffect(() => {
		const timer = window.setInterval(() => {
			setNow(Date.now());
		}, 30000);
		return () => {
			window.clearInterval(timer);
		};
	}, []);

	useEffect(() => {
		if (wasRunning.current && !running) {
			void reload();
		}
		wasRunning.current = running;
	}, [running, reload]);

	useEffect(() => {
		if (!catalog) {
			return;
		}
		const knownScenarios = new Set(
			catalog.scenarios.map((scenario) => scenario.scenario),
		);
		const knownModels = new Set(catalog.models.map((model) => model.key));
		setScenarioIds((current) => {
			const next = current.filter((id) => knownScenarios.has(id));
			if (sameIds(current, next)) {
				return current;
			}
			writeBenchmarkView({ scenarioIds: next });
			return next;
		});
		setModelKeys((current) => {
			const next = current.filter((key) => knownModels.has(key));
			if (sameIds(current, next)) {
				return current;
			}
			writeBenchmarkView({ modelKeys: next });
			return next;
		});
	}, [catalog]);

	const scenarios = useMemo(() => {
		const storedRows = catalog?.scenarios ?? [];
		const needle = scenarioQuery.trim().toLowerCase();
		if (!needle) {
			return storedRows;
		}
		return storedRows.filter((scenario) => {
			const haystack = `${scenario.name} ${scenario.scenario} ${scenario.description}`;
			return haystack.toLowerCase().includes(needle);
		});
	}, [catalog, scenarioQuery]);

	const models = useMemo(() => {
		const storedRows = catalog?.models ?? [];
		const needle = modelQuery.trim().toLowerCase();
		if (!needle) {
			return storedRows;
		}
		return storedRows.filter((model) => {
			const haystack = `${model.displayName} ${model.key}`;
			return haystack.toLowerCase().includes(needle);
		});
	}, [catalog, modelQuery]);

	const selectedScenarios = useMemo(() => {
		return new Set(scenarioIds);
	}, [scenarioIds]);

	const selectedModels = useMemo(() => {
		return new Set(modelKeys);
	}, [modelKeys]);

	const handleScenarioQuery = (event: ChangeEvent<HTMLInputElement>): void => {
		const next = event.target.value;
		setScenarioQuery(next);
		writeBenchmarkView({ scenarioQuery: next });
	};

	const handleModelQuery = (event: ChangeEvent<HTMLInputElement>): void => {
		const next = event.target.value;
		setModelQuery(next);
		writeBenchmarkView({ modelQuery: next });
	};

	const handleMode = (next: BenchmarkMode): void => {
		setMode(next);
		writeBenchmarkView({ mode: next });
	};

	const handleUpdate = (): void => {
		handleMode("update");
	};

	const handleRefresh = (): void => {
		handleMode("refresh");
	};

	const handleToggleScenario = (scenarioId: string): void => {
		const next = toggleId(scenarioIds, scenarioId);
		setScenarioIds(next);
		writeBenchmarkView({ scenarioIds: next });
	};

	const handleToggleModel = (modelKey: string): void => {
		const next = toggleId(modelKeys, modelKey);
		setModelKeys(next);
		writeBenchmarkView({ modelKeys: next });
	};

	const handleSelectScenarios = (): void => {
		const next = addVisible(
			scenarioIds,
			scenarios.map((scenario) => scenario.scenario),
		);
		setScenarioIds(next);
		writeBenchmarkView({ scenarioIds: next });
	};

	const handleClearScenarios = (): void => {
		const next = removeVisible(
			scenarioIds,
			scenarios.map((scenario) => scenario.scenario),
		);
		setScenarioIds(next);
		writeBenchmarkView({ scenarioIds: next });
	};

	const handleSelectModels = (): void => {
		const next = addVisible(
			modelKeys,
			models.map((model) => model.key),
		);
		setModelKeys(next);
		writeBenchmarkView({ modelKeys: next });
	};

	const handleClearModels = (): void => {
		const next = removeVisible(
			modelKeys,
			models.map((model) => model.key),
		);
		setModelKeys(next);
		writeBenchmarkView({ modelKeys: next });
	};

	const handleOpenScenario = (scenarioId: string): void => {
		navigate(`/benchmark/scenarios/${encodeURIComponent(scenarioId)}`);
	};

	const handleOpenModel = (modelId: string): void => {
		navigate(`/benchmark/models/${encodeURIComponent(modelId)}`);
	};

	const handleStart = (dryRun: boolean): void => {
		if (running || pendingKind.current) {
			return;
		}
		const kind: PendingJob = dryRun ? "dry" : "run";
		pendingKind.current = kind;
		setPending(kind);
		setJobError(null);
		void runJob(dryRun);
	};

	const handleDryRun = (): void => {
		handleStart(true);
	};

	const handleRun = (): void => {
		handleStart(false);
	};

	const runJob = async (dryRun: boolean): Promise<void> => {
		try {
			const started = await startBenchmarkJob({
				dryRun,
				// Page Update is service Run. Page Refresh is service Update.
				action: mode === "refresh" ? "update" : "run",
				scenarios: scenarioIds.length > 0 ? scenarioIds : undefined,
				models: modelKeys.length > 0 ? modelKeys : undefined,
			});
			if (started.alreadyRunning) {
				if (mounted.current) {
					setJobError(t("pages.benchmark.alreadyRunning"));
				}
				return;
			}
			await waitUntilJobEnds(started.id, () => mounted.current);
			if (!mounted.current) {
				return;
			}
			await reload();
			setNow(Date.now());
		} catch (reason) {
			if (!mounted.current) {
				return;
			}
			const message = reason instanceof Error ? reason.message : "";
			setJobError(message || t("pages.benchmark.failed"));
		} finally {
			pendingKind.current = null;
			if (mounted.current) {
				setPending(null);
			}
		}
	};

	const busy = running || pending !== null;
	const scenarioEmpty = scenarioQuery.trim()
		? t("pages.benchmark.noScenarioMatch")
		: t("pages.benchmark.emptyScenarios");
	const modelEmpty = modelQuery.trim()
		? t("pages.benchmark.noModelMatch")
		: t("pages.benchmark.emptyModels");
	const updateClass =
		mode === "update"
			? `${classes.modeButton} ${classes.modeOn}`
			: classes.modeButton;
	const refreshClass =
		mode === "refresh"
			? `${classes.modeButton} ${classes.modeOn}`
			: classes.modeButton;

	return (
		<div className={classes.page}>
			<div className={classes.header}>
				<div>
					<h1 className={classes.title}>{t("pages.benchmark.title")}</h1>
					<p className={classes.description}>
						{t("pages.benchmark.description")}
					</p>
				</div>
				<div className={classes.controls}>
					<fieldset className={classes.mode}>
						<legend className={classes.srOnly}>
							{t("pages.benchmark.mode")}
						</legend>
						<button
							type="button"
							aria-pressed={mode === "update"}
							className={updateClass}
							onClick={handleUpdate}
						>
							{t("pages.benchmark.update")}
						</button>
						<button
							type="button"
							aria-pressed={mode === "refresh"}
							className={refreshClass}
							onClick={handleRefresh}
						>
							{t("pages.benchmark.refresh")}
						</button>
					</fieldset>
					<Link to="/inference" className={classes.secondary}>
						<SlidersHorizontal size={14} strokeWidth={1.65} aria-hidden />
						{t("pages.benchmark.inference")}
					</Link>
					{showDryRun ? (
						<button
							type="button"
							className={classes.secondary}
							disabled={busy}
							aria-busy={pending === "dry"}
							onClick={handleDryRun}
						>
							{pending === "dry"
								? t("pages.benchmark.dryRunning")
								: t("pages.benchmark.dryRun")}
						</button>
					) : null}
					<button
						type="button"
						className={classes.button}
						disabled={busy}
						aria-busy={pending === "run"}
						onClick={handleRun}
					>
						<Play size={14} strokeWidth={1.65} aria-hidden />
						{pending === "run"
							? t("pages.benchmark.running")
							: t("pages.benchmark.run")}
					</button>
				</div>
			</div>
			{busy ? (
				<p className={classes.notice}>{t("pages.benchmark.busy")}</p>
			) : null}
			{jobError ? <p className={classes.error}>{jobError}</p> : null}
			<p className={classes.statusLine}>
				{selectionLabel(scenarioIds.length, modelKeys.length, mode, t)}
			</p>
			{loading && !catalog ? (
				<p className={classes.notice}>{t("pages.benchmark.loading")}</p>
			) : null}
			{error ? (
				<p className={classes.error}>
					{error || t("pages.benchmark.unavailable")}
				</p>
			) : null}
			{catalog ? (
				<div className={classes.columns}>
					<section className={classes.section} aria-label={t("nav.scenarios")}>
						<div className={classes.toolbar}>
							<label className={classes.search}>
								<span className={classes.srOnly}>
									{t("pages.benchmark.searchScenarios")}
								</span>
								<Search
									className={classes.searchIcon}
									size={14}
									strokeWidth={1.65}
									aria-hidden
								/>
								<input
									className={classes.searchInput}
									type="search"
									value={scenarioQuery}
									placeholder={t("pages.benchmark.searchScenariosPlaceholder")}
									onChange={handleScenarioQuery}
								/>
							</label>
							<button
								type="button"
								className={classes.textButton}
								onClick={handleSelectScenarios}
							>
								{t("pages.benchmark.selectAll")}
							</button>
							<button
								type="button"
								className={classes.textButton}
								onClick={handleClearScenarios}
							>
								{t("pages.benchmark.unselectAll")}
							</button>
						</div>
						{scenarios.length === 0 ? (
							<p className={classes.empty}>{scenarioEmpty}</p>
						) : (
							<BenchmarkScenarioTable
								scenarios={scenarios}
								selected={selectedScenarios}
								now={now}
								onToggle={handleToggleScenario}
								onOpen={handleOpenScenario}
							/>
						)}
					</section>
					<section
						className={classes.section}
						aria-label={t("pages.benchmark.activeModels")}
					>
						<div className={classes.modelHeading}>
							<h2 className={classes.sectionTitle}>
								{t("pages.benchmark.activeModels")}
							</h2>
							<div className={classes.toolbar}>
								<button
									type="button"
									className={`${classes.textButton} ${classes.compact}`}
									onClick={handleSelectModels}
								>
									{t("pages.benchmark.all")}
								</button>
								<button
									type="button"
									className={`${classes.textButton} ${classes.compact}`}
									onClick={handleClearModels}
								>
									{t("pages.benchmark.none")}
								</button>
							</div>
						</div>
						<label className={`${classes.search} ${classes.searchWide}`}>
							<span className={classes.srOnly}>
								{t("pages.benchmark.searchModels")}
							</span>
							<Search
								className={classes.searchIcon}
								size={14}
								strokeWidth={1.65}
								aria-hidden
							/>
							<input
								className={classes.searchInput}
								type="search"
								value={modelQuery}
								placeholder={t("pages.benchmark.searchModelsPlaceholder")}
								onChange={handleModelQuery}
							/>
						</label>
						{models.length === 0 ? (
							<p className={classes.empty}>{modelEmpty}</p>
						) : (
							<BenchmarkModelList
								models={models}
								selected={selectedModels}
								onToggle={handleToggleModel}
								onOpen={handleOpenModel}
							/>
						)}
					</section>
				</div>
			) : null}
		</div>
	);
};
