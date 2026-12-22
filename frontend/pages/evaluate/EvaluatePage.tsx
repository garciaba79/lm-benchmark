import { SquareCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { EvaluateCatalog } from "shared/types";
import { reportConsoleError } from "../../code/consoleReport.ts";
import {
	loadEvaluateCatalog,
	startEvaluateJob,
} from "../../code/evaluateApi.ts";
import {
	choiceValue,
	defaultEvaluationChoice,
	parseChoiceValue,
	savedEvaluationChoices,
} from "../../code/evaluationChoices.ts";
import { scenarioModelCount } from "../../code/itemCount.ts";
import { waitUntilJobEnds } from "../../code/modelsApi.ts";
import help from "../../components/HelpPopover.module.css";
import { HelpPopover } from "../../components/HelpPopover.tsx";
import { MissingPanel } from "../../components/MissingPanel.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { BenchmarkDialog } from "../benchmark/BenchmarkDialog.tsx";
import { EvaluateModelList, EvaluateScenarioList } from "./EvaluateLists.tsx";
import classes from "./evaluate.module.css";
import {
	type EvaluateChoice,
	type ModelSortKey,
	readEvaluateView,
	type ScenarioSortKey,
	type ScenarioStatusFilter,
	type SortDirection,
	writeEvaluateView,
} from "./evaluateState.ts";
import {
	actionLine,
	addVisible,
	matchesQuery,
	missingLines,
	modelLines,
	nextSort,
	removeVisible,
	requestCount,
	scenarioLines,
	selectionCoverage,
	sortModels,
	sortScenarios,
	statusSummary,
	visibleSelection,
} from "./formatEvaluate.ts";

type PendingJob = "run" | "dry";

export const EvaluatePage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { status } = useSettingsStatus();
	const stored = readEvaluateView();
	const [provider, setProvider] = useState(stored.provider);
	const [model, setModel] = useState(stored.model);
	const [choice, setChoice] = useState<EvaluateChoice>(stored.choice);
	const [scenarioQuery, setScenarioQuery] = useState(stored.scenarioQuery);
	const [scenarioStatus, setScenarioStatus] =
		useState<ScenarioStatusFilter | null>(stored.scenarioStatus);
	const [modelQuery, setModelQuery] = useState(stored.modelQuery);
	const [scenarioIds, setScenarioIds] = useState(stored.scenarioIds);
	const [modelKeys, setModelKeys] = useState(stored.modelKeys);
	const [scenarioSort, setScenarioSort] = useState<ScenarioSortKey>(
		stored.scenarioSort,
	);
	const [scenarioDirection, setScenarioDirection] = useState<SortDirection>(
		stored.scenarioDirection,
	);
	const [modelSort, setModelSort] = useState<ModelSortKey>(stored.modelSort);
	const [modelDirection, setModelDirection] = useState<SortDirection>(
		stored.modelDirection,
	);
	const [catalog, setCatalog] = useState<EvaluateCatalog | null>(null);
	const [listError, setListError] = useState(false);
	const [now, setNow] = useState(() => Date.now());
	const [pending, setPending] = useState<PendingJob | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [reloadToken, setReloadToken] = useState(0);
	const running = useRunningJob();
	const needsStudio = provider === "lm_studio";
	const dataReady = useDataReady(needsStudio);
	const pendingKind = useRef<PendingJob | null>(null);
	const mounted = useRef(true);
	const choices = savedEvaluationChoices(status);
	const showDryRun = status?.benchmark.showDryRun === true;
	const batchSize = status?.evaluation.batchSize ?? 1;

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);

	useEffect(() => {
		if (!status) {
			return;
		}
		const saved = savedEvaluationChoices(status);
		const current = readEvaluateView();
		const known = saved.find(
			(item) =>
				item.provider === current.provider && item.model === current.model,
		);
		const next = known ?? defaultEvaluationChoice(saved, status);
		setProvider(next?.provider ?? "");
		setModel(next?.model ?? "");
		if (
			next &&
			(next.provider !== current.provider || next.model !== current.model)
		) {
			writeEvaluateView({ provider: next.provider, model: next.model });
		}
	}, [status]);

	useEffect(() => {
		if (!provider || !model) {
			setCatalog(null);
			return;
		}
		let active = true;
		const generation = reloadToken;
		setListError(false);
		void loadEvaluateCatalog(provider, model)
			.then((next) => {
				if (active && generation === reloadToken) {
					setCatalog(next);
					setNow(Date.now());
				}
			})
			.catch(() => {
				if (!active) {
					return;
				}
				setCatalog(null);
				setListError(true);
			});
		return () => {
			active = false;
		};
	}, [provider, model, reloadToken]);

	useEffect(() => {
		if (!catalog) {
			return;
		}
		const knownScenarios = new Set(
			catalog.scenarios.map((scenario) => scenario.scenario),
		);
		const knownModels = new Set(catalog.models.map((item) => item.key));
		setScenarioIds((current) => {
			const next = current.filter((id) => knownScenarios.has(id));
			if (sameList(current, next)) {
				return current;
			}
			writeEvaluateView({ scenarioIds: next });
			return next;
		});
		setModelKeys((current) => {
			const next = current.filter((key) => knownModels.has(key));
			if (sameList(current, next)) {
				return current;
			}
			writeEvaluateView({ modelKeys: next });
			return next;
		});
	}, [catalog]);

	const modelMatches = useMemo(() => {
		return (catalog?.models ?? []).filter((item) =>
			matchesQuery(`${item.displayName} ${item.key}`, modelQuery),
		);
	}, [catalog, modelQuery]);

	const modelRun = useMemo(() => {
		return visibleSelection(
			catalog?.models ?? [],
			modelKeys,
			modelMatches,
			(item) => item.key,
		);
	}, [catalog, modelKeys, modelMatches]);

	const scenarioMatches = useMemo(() => {
		const lines = scenarioLines(catalog?.scenarios ?? [], modelRun.rows);
		return lines.filter((scenario) => {
			if (scenarioStatus && scenario.status !== scenarioStatus) {
				return false;
			}
			const haystack = `${scenario.name} ${scenario.scenario} ${scenario.description}`;
			return matchesQuery(haystack, scenarioQuery);
		});
	}, [catalog, modelRun.rows, scenarioQuery, scenarioStatus]);

	const scenarioRun = useMemo(() => {
		return visibleSelection(
			catalog?.scenarios ?? [],
			scenarioIds,
			scenarioMatches,
			(scenario) => scenario.scenario,
		);
	}, [catalog, scenarioIds, scenarioMatches]);

	const scenarios = useMemo(() => {
		return sortScenarios(scenarioMatches, scenarioSort, scenarioDirection);
	}, [scenarioMatches, scenarioSort, scenarioDirection]);

	const models = useMemo(() => {
		const lines = modelLines(catalog?.models ?? [], scenarioRun.rows);
		const visible = lines.filter((item) =>
			matchesQuery(`${item.displayName} ${item.key}`, modelQuery),
		);
		return sortModels(visible, modelSort, modelDirection);
	}, [catalog, scenarioRun.rows, modelQuery, modelSort, modelDirection]);

	const selectionHidden = scenarioRun.blocked || modelRun.blocked;

	const coverage = useMemo(() => {
		return selectionCoverage(
			scenarioRun.rows,
			modelRun.rows,
			scenarioIds.length > 0 || modelKeys.length > 0,
		);
	}, [scenarioRun.rows, modelRun.rows, scenarioIds.length, modelKeys.length]);

	const gaps = useMemo(() => {
		return missingLines(scenarioRun.rows, modelRun.rows);
	}, [scenarioRun.rows, modelRun.rows]);

	const requests = requestCount(
		scenarioRun.rows,
		modelRun.rows,
		choice,
		batchSize,
	);
	const busy = running || pending !== null;
	const blocked = busy || dataReady !== true || !catalog || !provider || !model;
	const runDisabled =
		blocked || selectionHidden || (choice === "missing" && coverage.complete);

	const handleProvider = (value: string): void => {
		const parsed = parseChoiceValue(value);
		if (!parsed) {
			return;
		}
		setProvider(parsed.provider);
		setModel(parsed.model);
		writeEvaluateView({ provider: parsed.provider, model: parsed.model });
	};

	const handleChoice = (next: EvaluateChoice): void => {
		setChoice(next);
		writeEvaluateView({ choice: next });
	};

	const handleScenarioSort = (key: ScenarioSortKey): void => {
		const next = nextSort(scenarioSort, scenarioDirection, key);
		setScenarioSort(next.key);
		setScenarioDirection(next.direction);
		writeEvaluateView({
			scenarioSort: next.key,
			scenarioDirection: next.direction,
		});
	};

	const handleModelSort = (key: ModelSortKey): void => {
		const next = nextSort(modelSort, modelDirection, key);
		setModelSort(next.key);
		setModelDirection(next.direction);
		writeEvaluateView({ modelSort: next.key, modelDirection: next.direction });
	};

	const begin = (dryRun: boolean): void => {
		if (pendingKind.current || !provider || !model) {
			return;
		}
		const kind: PendingJob = dryRun ? "dry" : "run";
		pendingKind.current = kind;
		setPending(kind);
		void runJob(dryRun);
	};

	const runJob = async (dryRun: boolean): Promise<void> => {
		const scenarioList =
			scenarioIds.length > 0
				? scenarioRun.rows.map((scenario) => scenario.scenario)
				: undefined;
		const modelList =
			modelKeys.length > 0 ? modelRun.rows.map((item) => item.key) : undefined;
		try {
			const started = await startEvaluateJob({
				dryRun,
				force: choice === "all",
				provider,
				model,
				scenarios: scenarioList,
				models: modelList,
			});
			if (started.alreadyRunning) {
				reportConsoleError(new Error(t("pages.evaluate.alreadyRunning")));
				return;
			}
			await waitUntilJobEnds(started.id, () => mounted.current);
			if (!mounted.current) {
				return;
			}
			setReloadToken((current) => current + 1);
			setNow(Date.now());
		} catch (reason) {
			if (!mounted.current) {
				return;
			}
			const message = reason instanceof Error ? reason.message : "";
			reportConsoleError(new Error(message || t("pages.evaluate.failed")));
		} finally {
			pendingKind.current = null;
			if (mounted.current) {
				setPending(null);
			}
		}
	};

	const handleStart = (dryRun: boolean): void => {
		if (blocked || selectionHidden) {
			return;
		}
		if (!dryRun && choice === "missing" && coverage.complete) {
			return;
		}
		if (!dryRun && choice === "all" && coverage.replacedRows > 1) {
			setConfirming(true);
			return;
		}
		begin(dryRun);
	};

	const summary = selectionHidden
		? t("pages.evaluate.selectionHidden")
		: statusSummary(coverage, t);
	const action = actionLine(choice, coverage, t);
	const fillClass =
		coverage.percent === 100
			? `${classes.progressFill} ${classes.progressDone}`
			: classes.progressFill;

	return (
		<div className={classes.page}>
			<div className={classes.header}>
				<div>
					<div className={classes.titleRow}>
						<h1 className={classes.title}>{t("pages.evaluate.title")}</h1>
						<HelpPopover
							label={t("pages.evaluate.shortcutsLabel")}
							title={t("pages.evaluate.shortcutsTitle")}
							variant="shortcuts"
						>
							<ul className={help.list}>
								<li className={help.item}>
									{t("pages.evaluate.shortcuts.arrows")}
								</li>
								<li className={help.item}>
									{t("pages.evaluate.shortcuts.one")}
								</li>
								<li className={help.item}>
									{t("pages.evaluate.shortcuts.many")}
								</li>
								<li className={help.item}>
									{t("pages.evaluate.shortcuts.shift")}
								</li>
								<li className={help.item}>
									{t("pages.evaluate.shortcuts.space")}
								</li>
								<li className={help.item}>
									{t("pages.evaluate.shortcuts.click")}
								</li>
							</ul>
						</HelpPopover>
					</div>
					<p className={classes.description}>
						{t("pages.evaluate.description")}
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
					<select
						className={classes.select}
						aria-label={t("pages.evaluate.providerLabel")}
						value={provider && model ? choiceValue(provider, model) : ""}
						onChange={(event) => {
							handleProvider(event.target.value);
						}}
					>
						{choices.length === 0 ? (
							<option value="">{t("pages.evaluate.noProvider")}</option>
						) : null}
						{choices.map((item) => (
							<option
								key={choiceValue(item.provider, item.model)}
								value={choiceValue(item.provider, item.model)}
							>
								{item.label}
							</option>
						))}
					</select>
					<fieldset
						className={classes.segmented}
						aria-label={t("pages.evaluate.choice")}
					>
						<button
							type="button"
							className={classes.segment}
							aria-pressed={choice === "missing"}
							onClick={() => {
								handleChoice("missing");
							}}
						>
							{t("pages.evaluate.missing")}
						</button>
						<button
							type="button"
							className={classes.segment}
							aria-pressed={choice === "all"}
							onClick={() => {
								handleChoice("all");
							}}
						>
							{t("pages.evaluate.all")}
						</button>
					</fieldset>
					{showDryRun ? (
						<button
							type="button"
							className={classes.secondary}
							disabled={blocked || selectionHidden}
							aria-busy={pending === "dry"}
							onClick={() => {
								handleStart(true);
							}}
						>
							{pending === "dry"
								? t("pages.evaluate.dryRunning")
								: t("pages.evaluate.dryRun")}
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
						<SquareCheck size={14} strokeWidth={1.65} aria-hidden />
						{pending === "run"
							? t("pages.evaluate.running")
							: t("pages.evaluate.run")}
					</button>
				</div>
			</div>
			{listError ? (
				<p className={classes.notice}>{t("pages.evaluate.unavailable")}</p>
			) : null}
			{!listError && status && choices.length === 0 ? (
				<p className={classes.notice}>{t("pages.evaluate.noProvider")}</p>
			) : null}
			{catalog ? (
				<MissingPanel
					buttonName={t("pages.evaluate.missingButton")}
					heading={t("pages.evaluate.missingHeading")}
					longLine={(count) => t("pages.evaluate.missingLong", { count })}
					completeLine={t("pages.evaluate.actionComplete")}
					rows={gaps}
					done={coverage.complete}
				>
					{({ button, panel }) => (
						<>
							<section
								className={classes.statusBlock}
								aria-label={t("pages.evaluate.statusLabel")}
							>
								<div className={classes.statusTop}>
									<div className={classes.statusLeft}>
										<p className={classes.summary}>{summary}</p>
										{button}
									</div>
									<div className={classes.statusRight}>
										{!selectionHidden && requests > 3 ? (
											<p className={classes.batch}>
												{t("pages.evaluate.batchHint", { count: requests })}
											</p>
										) : null}
										{selectionHidden ? null : (
											<p className={classes.action}>{action}</p>
										)}
									</div>
								</div>
								<div className={classes.progressTrack} aria-hidden="true">
									<div
										className={fillClass}
										style={{ width: `${coverage.percent}%` }}
									/>
								</div>
							</section>
							{panel}
						</>
					)}
				</MissingPanel>
			) : null}
			{catalog ? (
				<div className={classes.columns}>
					<EvaluateScenarioList
						rows={scenarios}
						checked={scenarioIds}
						query={scenarioQuery}
						status={scenarioStatus}
						sortKey={scenarioSort}
						sortDirection={scenarioDirection}
						now={now}
						onQuery={(value) => {
							setScenarioQuery(value);
							writeEvaluateView({ scenarioQuery: value });
						}}
						onStatus={(value) => {
							const next = scenarioStatus === value ? null : value;
							setScenarioStatus(next);
							writeEvaluateView({ scenarioStatus: next });
						}}
						onSort={handleScenarioSort}
						onChecked={(next) => {
							setScenarioIds(next);
							writeEvaluateView({ scenarioIds: next });
						}}
						onAll={() => {
							const next = addVisible(
								scenarioIds,
								scenarios.map((scenario) => scenario.scenario),
							);
							setScenarioIds(next);
							writeEvaluateView({ scenarioIds: next });
						}}
						onNone={() => {
							const next = removeVisible(
								scenarioIds,
								scenarios.map((scenario) => scenario.scenario),
							);
							setScenarioIds(next);
							writeEvaluateView({ scenarioIds: next });
						}}
						onOpen={(id) => {
							navigate(`/scenarios/${encodeURIComponent(id)}`);
						}}
					/>
					<EvaluateModelList
						rows={models}
						checked={modelKeys}
						query={modelQuery}
						sortKey={modelSort}
						sortDirection={modelDirection}
						onQuery={(value) => {
							setModelQuery(value);
							writeEvaluateView({ modelQuery: value });
						}}
						onSort={handleModelSort}
						onChecked={(next) => {
							setModelKeys(next);
							writeEvaluateView({ modelKeys: next });
						}}
						onAll={() => {
							const next = addVisible(
								modelKeys,
								models.map((item) => item.key),
							);
							setModelKeys(next);
							writeEvaluateView({ modelKeys: next });
						}}
						onNone={() => {
							const next = removeVisible(
								modelKeys,
								models.map((item) => item.key),
							);
							setModelKeys(next);
							writeEvaluateView({ modelKeys: next });
						}}
						onOpen={(id) => {
							navigate(`/models/${encodeURIComponent(id)}`);
						}}
					/>
				</div>
			) : null}
			{confirming ? (
				<BenchmarkDialog
					title={t("pages.evaluate.confirmTitle")}
					body={t("pages.evaluate.confirmBody")}
					confirmLabel={t("pages.evaluate.confirmContinue")}
					cancelLabel={t("pages.evaluate.confirmCancel")}
					onConfirm={() => {
						setConfirming(false);
						begin(false);
					}}
					onCancel={() => {
						setConfirming(false);
					}}
				/>
			) : null}
		</div>
	);
};

const sameList = (
	left: readonly string[],
	right: readonly string[],
): boolean => {
	if (left.length !== right.length) {
		return false;
	}
	for (let index = 0; index < left.length; index += 1) {
		if (left[index] !== right[index]) {
			return false;
		}
	}
	return true;
};
