import { Play, Search, SlidersHorizontal } from "lucide-react";
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { startBenchmarkJob } from "../../code/benchmarkApi.ts";
import { reportConsoleError } from "../../code/consoleReport.ts";
import { scenarioModelCount } from "../../code/itemCount.ts";
import { waitUntilJobEnds } from "../../code/modelsApi.ts";
import { ListSelectionHelp } from "../../components/ListSelectionHelp.tsx";
import { MissingPanel } from "../../components/MissingPanel.tsx";
import { useBenchmarkCatalog } from "../../hooks/useBenchmarkCatalog.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useServicesReady } from "../../hooks/useServicesReady.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { BenchmarkDialog } from "./BenchmarkDialog.tsx";
import { BenchmarkModelList } from "./BenchmarkModelList.tsx";
import { BenchmarkScenarioTable } from "./BenchmarkScenarioTable.tsx";
import classes from "./benchmark.module.css";
import {
	type BenchmarkChoice,
	readBenchmarkView,
	type ScenarioStatusFilter,
	writeBenchmarkView,
} from "./benchmarkState.ts";
import {
	actionLine,
	addVisible,
	type ModelSortKey,
	matchesQuery,
	missingLines,
	modelLines,
	removeVisible,
	type ScenarioSortKey,
	type SortDirection,
	sameIds,
	scenarioLines,
	scopeRows,
	selectionCoverage,
	sortModels,
	sortScenarios,
	statusSummary,
	toggleId,
} from "./formatRun.ts";

type PendingJob = "run" | "dry";

const statusFilters: readonly ScenarioStatusFilter[] = [
	"complete",
	"partial",
	"none",
];

export const BenchmarkPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const stored = readBenchmarkView();
	const { catalog, loading, reload } = useBenchmarkCatalog();
	const running = useRunningJob();
	const servicesReady = useServicesReady() === true;
	const { status } = useSettingsStatus();
	const showDryRun = status?.benchmark.showDryRun === true;
	const [choice, setChoice] = useState<BenchmarkChoice>(stored.choice);
	const [scenarioQuery, setScenarioQuery] = useState(stored.scenarioQuery);
	const [scenarioStatus, setScenarioStatus] = useState(stored.scenarioStatus);
	const [modelQuery, setModelQuery] = useState(stored.modelQuery);
	const [scenarioIds, setScenarioIds] = useState(stored.scenarioIds);
	const [modelKeys, setModelKeys] = useState(stored.modelKeys);
	const [scenarioSort, setScenarioSort] = useState<ScenarioSortKey>("name");
	const [scenarioDirection, setScenarioDirection] =
		useState<SortDirection>("asc");
	const [modelSort, setModelSort] = useState<ModelSortKey>("name");
	const [modelDirection, setModelDirection] = useState<SortDirection>("asc");
	const [pending, setPending] = useState<PendingJob | null>(null);
	const [confirming, setConfirming] = useState(false);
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

	const scenarioScope = useMemo(() => {
		return scopeRows(
			catalog?.scenarios ?? [],
			scenarioIds,
			(scenario) => scenario.scenario,
		);
	}, [catalog, scenarioIds]);

	const modelScope = useMemo(() => {
		return scopeRows(catalog?.models ?? [], modelKeys, (model) => model.key);
	}, [catalog, modelKeys]);

	const scenarios = useMemo(() => {
		const lines = scenarioLines(catalog?.scenarios ?? [], modelScope);
		const visible = lines.filter((scenario) => {
			if (scenarioStatus && scenario.status !== scenarioStatus) {
				return false;
			}
			const haystack = `${scenario.name} ${scenario.scenario} ${scenario.description}`;
			return matchesQuery(haystack, scenarioQuery);
		});
		return sortScenarios(visible, scenarioSort, scenarioDirection);
	}, [
		catalog,
		modelScope,
		scenarioQuery,
		scenarioStatus,
		scenarioSort,
		scenarioDirection,
	]);

	const models = useMemo(() => {
		const lines = modelLines(catalog?.models ?? [], scenarioScope);
		const visible = lines.filter((model) => {
			const haystack = `${model.displayName} ${model.key}`;
			return matchesQuery(haystack, modelQuery);
		});
		return sortModels(visible, modelSort, modelDirection);
	}, [catalog, scenarioScope, modelQuery, modelSort, modelDirection]);

	const coverage = useMemo(() => {
		return selectionCoverage(
			scenarioScope,
			modelScope,
			scenarioIds.length > 0 || modelKeys.length > 0,
		);
	}, [scenarioScope, modelScope, scenarioIds.length, modelKeys.length]);

	const gaps = useMemo(() => {
		return missingLines(scenarioScope, modelScope);
	}, [scenarioScope, modelScope]);

	const handleScenarioQuery = (event: ChangeEvent<HTMLInputElement>): void => {
		const next = event.target.value;
		setScenarioQuery(next);
		writeBenchmarkView({ scenarioQuery: next });
	};

	const handleScenarioStatus = (next: ScenarioStatusFilter): void => {
		const value = scenarioStatus === next ? null : next;
		setScenarioStatus(value);
		writeBenchmarkView({ scenarioStatus: value });
	};

	const handleModelQuery = (event: ChangeEvent<HTMLInputElement>): void => {
		const next = event.target.value;
		setModelQuery(next);
		writeBenchmarkView({ modelQuery: next });
	};

	const handleChoice = (next: BenchmarkChoice): void => {
		setChoice(next);
		writeBenchmarkView({ choice: next });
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

	const handleScenarioSort = (key: ScenarioSortKey): void => {
		if (key === scenarioSort) {
			setScenarioDirection((current) => (current === "asc" ? "desc" : "asc"));
			return;
		}
		setScenarioSort(key);
		setScenarioDirection("asc");
	};

	const handleModelSort = (key: ModelSortKey): void => {
		if (key === modelSort) {
			setModelDirection((current) => (current === "asc" ? "desc" : "asc"));
			return;
		}
		setModelSort(key);
		setModelDirection("asc");
	};

	const handleOpenScenario = (scenarioId: string): void => {
		navigate(`/scenarios/${encodeURIComponent(scenarioId)}`);
	};

	const handleOpenModel = (modelId: string): void => {
		navigate(`/models/${encodeURIComponent(modelId)}`);
	};

	const handleStart = (dryRun: boolean): void => {
		if (running || pendingKind.current || !servicesReady || !catalog) {
			return;
		}
		if (!dryRun && choice === "missing" && coverage.complete) {
			return;
		}
		if (!dryRun && choice === "all" && coverage.storedCount > 1) {
			setConfirming(true);
			return;
		}
		begin(dryRun);
	};

	const handleConfirm = (): void => {
		setConfirming(false);
		begin(false);
	};

	const handleCancelConfirm = (): void => {
		setConfirming(false);
	};

	const begin = (dryRun: boolean): void => {
		if (pendingKind.current) {
			return;
		}
		const kind: PendingJob = dryRun ? "dry" : "run";
		pendingKind.current = kind;
		setPending(kind);
		void runJob(dryRun);
	};

	const runJob = async (dryRun: boolean): Promise<void> => {
		try {
			const started = await startBenchmarkJob({
				dryRun,
				action: choice === "all" ? "update" : "run",
				scenarios: scenarioIds.length > 0 ? scenarioIds : undefined,
				models: modelKeys.length > 0 ? modelKeys : undefined,
			});
			if (started.alreadyRunning) {
				reportConsoleError(new Error(t("pages.benchmark.alreadyRunning")));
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
			reportConsoleError(new Error(message || t("pages.benchmark.failed")));
		} finally {
			pendingKind.current = null;
			if (mounted.current) {
				setPending(null);
			}
		}
	};

	const busy = running || pending !== null;
	const blocked = busy || !servicesReady || !catalog;
	const runDisabled = blocked || (choice === "missing" && coverage.complete);
	const scenarioEmpty = scenarioQuery.trim()
		? t("pages.benchmark.noScenarioMatch")
		: scenarioStatus
			? t("pages.benchmark.noScenarioStatus")
			: t("pages.benchmark.emptyScenarios");
	const modelEmpty = modelQuery.trim()
		? t("pages.benchmark.noModelMatch")
		: t("pages.benchmark.emptyModels");
	const scenarioChecked = new Set(scenarioIds);
	const visibleScenarioIds = scenarios.map((scenario) => scenario.scenario);
	const scenariosAllOn =
		visibleScenarioIds.length > 0 &&
		visibleScenarioIds.every((id) => scenarioChecked.has(id));
	const scenariosNoneOn = visibleScenarioIds.every(
		(id) => !scenarioChecked.has(id),
	);
	const modelChecked = new Set(modelKeys);
	const visibleModelKeys = models.map((model) => model.key);
	const modelsAllOn =
		visibleModelKeys.length > 0 &&
		visibleModelKeys.every((key) => modelChecked.has(key));
	const modelsNoneOn = visibleModelKeys.every((key) => !modelChecked.has(key));
	const fillClass =
		coverage.percent === 100
			? `${classes.progressFill} ${classes.progressDone}`
			: classes.progressFill;
	const summary = statusSummary(coverage, t);
	const action = actionLine(choice, coverage, t);

	return (
		<div className={classes.page}>
			<div className={classes.header}>
				<div>
					<div className={classes.titleRow}>
						<h1 className={classes.title}>{t("pages.benchmark.title")}</h1>
						<ListSelectionHelp />
					</div>
					<p className={classes.description}>
						{t("pages.benchmark.description")}
					</p>
					{catalog ? (
						<p className={classes.count}>
							{scenarioModelCount(
								catalog.scenarios.length,
								catalog.models.length,
								t,
							)}
						</p>
					) : null}
				</div>
				<div className={classes.controls}>
					<fieldset
						className={classes.segmented}
						aria-label={t("pages.benchmark.choice")}
					>
						<button
							type="button"
							aria-pressed={choice === "missing"}
							className={classes.segment}
							onClick={() => {
								handleChoice("missing");
							}}
						>
							{t("pages.benchmark.missing")}
						</button>
						<button
							type="button"
							aria-pressed={choice === "all"}
							className={classes.segment}
							onClick={() => {
								handleChoice("all");
							}}
						>
							{t("pages.benchmark.all")}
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
							disabled={blocked}
							aria-busy={pending === "dry"}
							onClick={() => {
								handleStart(true);
							}}
						>
							{pending === "dry"
								? t("pages.benchmark.dryRunning")
								: t("pages.benchmark.dryRun")}
						</button>
					) : null}
					<button
						type="button"
						className={classes.button}
						disabled={runDisabled}
						aria-busy={pending === "run"}
						onClick={() => {
							handleStart(false);
						}}
					>
						<Play size={14} strokeWidth={1.65} aria-hidden />
						{pending === "run"
							? t("pages.benchmark.running")
							: t("pages.benchmark.run")}
					</button>
				</div>
			</div>
			{catalog ? (
				<MissingPanel
					buttonName={t("pages.benchmark.missingButton")}
					heading={t("pages.benchmark.missingHeading")}
					longLine={(count) => t("pages.benchmark.missingLong", { count })}
					completeLine={t("pages.benchmark.actionComplete")}
					rows={gaps}
					done={coverage.complete}
				>
					{({ button, panel }) => (
						<section
							className={classes.statusBlock}
							aria-label={t("pages.benchmark.statusLabel")}
						>
							<div className={classes.statusTop}>
								<div className={classes.statusLeft}>
									<p className={classes.summary}>{summary}</p>
									{button}
								</div>
								<p className={classes.action}>{action}</p>
							</div>
							<div className={classes.progressTrack} aria-hidden="true">
								<div
									className={fillClass}
									style={{ width: `${coverage.percent}%` }}
								/>
							</div>
							{panel}
						</section>
					)}
				</MissingPanel>
			) : null}
			{loading && !catalog ? (
				<p className={classes.notice}>{t("pages.benchmark.loading")}</p>
			) : null}
			{!loading && !catalog ? (
				<p className={classes.notice}>{t("pages.benchmark.unavailable")}</p>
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
							<fieldset
								className={classes.segmented}
								aria-label={t("pages.benchmark.scenarioSelection")}
							>
								<button
									type="button"
									className={classes.segment}
									aria-pressed={scenariosAllOn}
									onClick={handleSelectScenarios}
								>
									{t("pages.benchmark.allRows")}
								</button>
								<button
									type="button"
									className={classes.segment}
									aria-pressed={scenariosNoneOn}
									onClick={handleClearScenarios}
								>
									{t("pages.benchmark.noneRows")}
								</button>
							</fieldset>
							<fieldset
								className={classes.segmented}
								aria-label={t("pages.benchmark.statusFilter")}
							>
								{statusFilters.map((value) => (
									<button
										key={value}
										type="button"
										className={classes.segment}
										aria-pressed={scenarioStatus === value}
										onClick={() => {
											handleScenarioStatus(value);
										}}
									>
										{t(`pages.benchmark.statusWord.${value}`)}
									</button>
								))}
							</fieldset>
						</div>
						{scenarios.length === 0 ? (
							<p className={classes.empty}>{scenarioEmpty}</p>
						) : (
							<BenchmarkScenarioTable
								scenarios={scenarios}
								selected={new Set(scenarioIds)}
								sortKey={scenarioSort}
								sortDirection={scenarioDirection}
								now={now}
								onSort={handleScenarioSort}
								onToggle={handleToggleScenario}
								onOpen={handleOpenScenario}
							/>
						)}
					</section>
					<section className={classes.section} aria-label={t("nav.models")}>
						<div className={classes.toolbar}>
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
							<fieldset
								className={classes.segmented}
								aria-label={t("pages.benchmark.modelSelection")}
							>
								<button
									type="button"
									className={classes.segment}
									aria-pressed={modelsAllOn}
									onClick={handleSelectModels}
								>
									{t("pages.benchmark.allRows")}
								</button>
								<button
									type="button"
									className={classes.segment}
									aria-pressed={modelsNoneOn}
									onClick={handleClearModels}
								>
									{t("pages.benchmark.noneRows")}
								</button>
							</fieldset>
						</div>
						{models.length === 0 ? (
							<p className={classes.empty}>{modelEmpty}</p>
						) : (
							<BenchmarkModelList
								models={models}
								selected={new Set(modelKeys)}
								sortKey={modelSort}
								sortDirection={modelDirection}
								onSort={handleModelSort}
								onToggle={handleToggleModel}
								onOpen={handleOpenModel}
							/>
						)}
					</section>
				</div>
			) : null}
			{confirming ? (
				<BenchmarkDialog
					title={t("pages.benchmark.confirmTitle")}
					body={t("pages.benchmark.confirmBody")}
					confirmLabel={t("pages.benchmark.confirmContinue")}
					cancelLabel={t("pages.benchmark.confirmCancel")}
					onConfirm={handleConfirm}
					onCancel={handleCancelConfirm}
				/>
			) : null}
		</div>
	);
};
