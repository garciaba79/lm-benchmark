import { Typography } from "@mantine/core";
import { Markdown } from "@tanstack/markdown/react";
import {
	ArrowUpRight,
	ChevronLeft,
	ChevronRight,
	MessageSquare,
	Pin,
} from "lucide-react";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { EvaluationIndex, EvaluationReport, PinRef } from "shared/types";
import { reportConsoleError } from "../../code/consoleReport.ts";
import {
	deleteScenarioEvaluations,
	deleteStoredEvaluation,
	loadEvaluationIndex,
	loadEvaluationReport,
} from "../../code/evaluationApi.ts";
import {
	conversationPath,
	evaluationChoiceLabel,
	evaluationPath,
} from "../../code/evaluationChoices.ts";
import { usePageChrome } from "../../code/pageChrome.tsx";
import help from "../../components/HelpPopover.module.css";
import { HelpPopover } from "../../components/HelpPopover.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { usePins } from "../../hooks/usePins.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { BenchmarkDialog } from "../benchmark/BenchmarkDialog.tsx";
import classes from "./evaluations.module.css";
import {
	type EvaluationDetailTab,
	readEvaluationQuery,
	readEvaluationScroll,
	readEvaluationSelection,
	readEvaluationSort,
	readEvaluationTab,
	reportSelectionKey,
	writeEvaluationQuery,
	writeEvaluationScroll,
	writeEvaluationSelection,
	writeEvaluationSort,
	writeEvaluationTab,
} from "./evaluationsState.ts";
import {
	filterScoreRows,
	formatEvaluatedDate,
	formatScore,
	formatTotalTime,
	isScoreSortColumn,
	type ScoreSortColumn,
	scorePeaks,
	sortScoreRows,
	toggleScoreKey,
} from "./formatReport.ts";
import { ScoreFooter, ScoreHeading, ScoreTable } from "./ScoreTable.tsx";

export const EvaluationsPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const params = useParams();
	const { setCrumbLabel } = usePageChrome();
	const scenarioId = params.scenarioId ?? "";
	const provider = params.provider ?? "";
	const model = params.model ?? "";
	const routed = Boolean(scenarioId && provider && model);
	const running = useRunningJob();
	const dataReady = useDataReady(false);
	const [index, setIndex] = useState<EvaluationIndex | null>(null);
	const [report, setReport] = useState<EvaluationReport | null>(null);
	const [reportMissing, setReportMissing] = useState(false);
	const [query, setQuery] = useState(readEvaluationQuery);
	const [sortColumn, setSortColumn] = useState<ScoreSortColumn | null>(
		() => readEvaluationSort().column,
	);
	const [sortDirection, setSortDirection] = useState(
		() => readEvaluationSort().direction,
	);
	const [selected, setSelected] = useState<string[]>([]);
	const [tab, setTab] = useState<EvaluationDetailTab>(readEvaluationTab);
	const [confirm, setConfirm] = useState<"one" | "all" | null>(null);

	const loadIndex = useCallback((): void => {
		void loadEvaluationIndex()
			.then((next) => {
				setIndex(next);
			})
			.catch(() => {
				setIndex(null);
			});
	}, []);

	const loadReport = useCallback((): void => {
		if (!routed) {
			setReport(null);
			setReportMissing(false);
			return;
		}
		setReportMissing(false);
		void loadEvaluationReport(scenarioId, provider, model)
			.then((next) => {
				setReport(next);
				setReportMissing(next === null);
			})
			.catch(() => {
				setReport(null);
				setReportMissing(true);
			});
	}, [routed, scenarioId, provider, model]);

	useEffect(() => {
		loadIndex();
	}, [loadIndex]);

	useEffect(() => {
		loadReport();
	}, [loadReport]);
	useReloadWhenReady(dataReady, () => {
		loadIndex();
		loadReport();
	});

	useEffect(() => {
		if (!routed) {
			return;
		}
		const key = reportSelectionKey(scenarioId, provider, model);
		setSelected(readEvaluationSelection(key));
	}, [routed, scenarioId, provider, model]);

	const scenario = index?.scenarios.find((item) => item.id === scenarioId);
	const activeReport =
		report &&
		report.id === scenarioId &&
		report.provider === provider &&
		report.model === model
			? report
			: null;
	const businessKey = activeReport?.scenario ?? scenario?.scenario ?? "";
	const displayName = activeReport?.name || scenario?.name || "";
	const hasReport = activeReport !== null;

	useLayoutEffect(() => {
		if (!hasReport || tab !== "overview") {
			return;
		}
		const body = evaluationScroller();
		if (!body) {
			return;
		}
		body.scrollTop = readEvaluationScroll();
		const update = (): void => {
			const overflowing = body.scrollHeight > body.clientHeight + 1;
			const atBottom =
				body.scrollTop + body.clientHeight >= body.scrollHeight - 1;
			body.classList.toggle(classes.bodyFading, body.scrollTop > 0);
			body.classList.toggle(classes.bodyFadingBottom, overflowing && !atBottom);
		};
		update();
		body.addEventListener("scroll", update, { passive: true });
		const observer = new ResizeObserver(update);
		observer.observe(body);
		const overview = body.querySelector("[data-evaluation-overview]");
		if (overview instanceof HTMLElement) {
			observer.observe(overview);
		}
		return () => {
			body.removeEventListener("scroll", update);
			observer.disconnect();
			body.classList.remove(classes.bodyFading, classes.bodyFadingBottom);
		};
	}, [hasReport, tab]);

	useLayoutEffect(() => {
		return () => {
			if (readEvaluationTab() !== "overview") {
				return;
			}
			const body = evaluationScroller();
			if (body) {
				writeEvaluationScroll(body.scrollTop);
			}
		};
	}, []);
	const reports = useMemo(() => {
		if (!index || !provider || !model) {
			return [];
		}
		return index.scenarios.filter((item) =>
			item.pairs.some(
				(pair) => pair.provider === provider && pair.model === model,
			),
		);
	}, [index, provider, model]);
	const reportIndex = reports.findIndex((item) => item.id === scenarioId);
	const blocked = running || dataReady !== true;
	const filtered = activeReport
		? filterScoreRows(activeReport.rows, query)
		: [];
	const rows = sortScoreRows(filtered, sortColumn, sortDirection);
	const peaks = scorePeaks(activeReport?.rows ?? []);
	const selection = new Set(selected);
	const pinAllowed =
		Boolean(businessKey) && !blocked && (index === null || Boolean(scenario));

	useEffect(() => {
		setCrumbLabel(displayName || null);
		return () => {
			setCrumbLabel(null);
		};
	}, [displayName, setCrumbLabel]);

	const reloadIndex = async (): Promise<EvaluationIndex | null> => {
		try {
			const next = await loadEvaluationIndex();
			setIndex(next);
			return next;
		} catch (error) {
			setIndex(null);
			reportConsoleError(error);
			return null;
		}
	};

	const openReport = (
		id: string,
		nextProvider: string,
		nextModel: string,
	): void => {
		navigate(evaluationPath(id, nextProvider, nextModel), { replace: true });
	};

	const handleQuery = (value: string): void => {
		setQuery(value);
		writeEvaluationQuery(value);
	};

	const handleSort = (column: ScoreSortColumn): void => {
		if (!isScoreSortColumn(column)) {
			return;
		}
		if (column === sortColumn) {
			const nextDirection = sortDirection === "asc" ? "desc" : "asc";
			setSortDirection(nextDirection);
			writeEvaluationSort(column, nextDirection);
			return;
		}
		setSortColumn(column);
		setSortDirection("asc");
		writeEvaluationSort(column, "asc");
	};

	const handleToggle = (key: string, additive: boolean): void => {
		const next = toggleScoreKey(selected, key, additive);
		setSelected(next);
		if (routed) {
			writeEvaluationSelection(
				reportSelectionKey(scenarioId, provider, model),
				next,
			);
		}
	};

	const handleDelete = async (): Promise<void> => {
		if (!routed || !confirm) {
			return;
		}
		const mode = confirm;
		setConfirm(null);
		try {
			if (mode === "one") {
				await deleteStoredEvaluation({ scenarioId, provider, model });
			} else {
				await deleteScenarioEvaluations(scenarioId);
			}
			const next = await reloadIndex();
			const destination = next?.newest;
			if (!destination) {
				navigate("/evaluations", { replace: true });
				return;
			}
			navigate(
				evaluationPath(
					destination.scenarioId,
					destination.provider,
					destination.model,
				),
				{ replace: true },
			);
		} catch (error) {
			reportConsoleError(error);
		}
	};

	const currentRef = (): PinRef | null => {
		if (!businessKey || !provider || !model) {
			return null;
		}
		return { scenario: businessKey, provider, model };
	};

	const pins = usePins({
		kind: "evaluation",
		current: currentRef,
		label: (ref) => pinLabel(index, ref),
		open: (ref) => {
			const match = index?.scenarios.find(
				(item) =>
					item.scenario === ref.scenario &&
					item.pairs.some(
						(pair) =>
							pair.provider === ref.provider && pair.model === ref.model,
					),
			);
			if (!match || !ref.provider || !ref.model) {
				return;
			}
			navigate(evaluationPath(match.id, ref.provider, ref.model));
		},
		exists: (ref) => {
			if (!index) {
				return "unknown";
			}
			return index.scenarios.some(
				(item) =>
					item.scenario === ref.scenario &&
					item.pairs.some(
						(pair) =>
							pair.provider === ref.provider && pair.model === ref.model,
					),
			);
		},
		scroll: {
			read: () => evaluationScroller()?.scrollTop ?? 0,
			write: (position) => {
				const main = evaluationScroller();
				if (main) {
					main.scrollTop = position;
				}
				writeEvaluationScroll(position);
			},
		},
	});

	const handlePin = (): void => {
		const ref = currentRef();
		if (!ref || !pinAllowed) {
			return;
		}
		if (pins.pinned) {
			pins.unpin(ref);
			return;
		}
		pins.pin();
	};

	const handleTab = (nextTab: EvaluationDetailTab): void => {
		if (nextTab === tab) {
			return;
		}
		if (tab === "overview") {
			const body = evaluationScroller();
			if (body) {
				writeEvaluationScroll(body.scrollTop);
			}
		}
		setTab(nextTab);
		writeEvaluationTab(nextTab);
	};

	const handleOverviewTab = (): void => {
		handleTab("overview");
	};

	const handleScoresTab = (): void => {
		handleTab("scores");
	};

	const modelLabel = evaluationChoiceLabel(
		activeReport?.provider || provider,
		activeReport?.model || model,
	);
	const previous = reportIndex > 0 ? reports[reportIndex - 1] : null;
	const next =
		reportIndex >= 0 && reportIndex < reports.length - 1
			? reports[reportIndex + 1]
			: null;
	const pinClass = pins.pinned
		? `${classes.secondary} ${classes.pinned}`
		: classes.secondary;

	if (reportMissing) {
		return (
			<div className={classes.page}>
				<p className={classes.muted}>{t("pages.evaluations.empty")}</p>
			</div>
		);
	}

	return (
		<div className={classes.page}>
			<header className={classes.header}>
				{displayName ? (
					<div>
						<div className={classes.detailHeader}>
							<div>
								<h1 className={classes.title}>{displayName}</h1>
								{businessKey ? (
									<p className={classes.scenarioKey}>{businessKey}</p>
								) : null}
							</div>
						</div>
						<div className={classes.detailActions}>
							<div className={classes.actionsLeft}>
								<button
									type="button"
									className={classes.secondary}
									disabled={!previous}
									onClick={() => {
										if (previous) {
											openReport(previous.id, provider, model);
										}
									}}
								>
									<ChevronLeft size={14} strokeWidth={1.65} aria-hidden />
									{t("pages.evaluations.previous")}
								</button>
								<button
									type="button"
									className={classes.secondary}
									disabled={!next}
									onClick={() => {
										if (next) {
											openReport(next.id, provider, model);
										}
									}}
								>
									{t("pages.evaluations.next")}
									<ChevronRight size={14} strokeWidth={1.65} aria-hidden />
								</button>
								{scenarioId ? (
									<Link
										className={classes.secondary}
										to={`/scenarios/${encodeURIComponent(scenarioId)}`}
									>
										{t("pages.evaluations.viewScenario")}
										<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
									</Link>
								) : null}
								{activeReport ? (
									<Link
										className={classes.secondary}
										to={conversationPath(scenarioId, provider, model)}
									>
										{t("pages.evaluations.viewConversation")}
										<MessageSquare size={14} strokeWidth={1.65} aria-hidden />
									</Link>
								) : (
									<button type="button" className={classes.secondary} disabled>
										{t("pages.evaluations.viewConversation")}
										<MessageSquare size={14} strokeWidth={1.65} aria-hidden />
									</button>
								)}
								<button
									type="button"
									className={pinClass}
									aria-pressed={pins.pinned}
									disabled={!pinAllowed}
									onClick={handlePin}
								>
									{t("pages.evaluations.pin")}
									<Pin size={14} strokeWidth={1.65} aria-hidden />
								</button>
							</div>
							<div className={classes.actionsRight}>
								<button
									type="button"
									className={classes.danger}
									disabled={blocked || !activeReport}
									onClick={() => {
										setConfirm("one");
									}}
								>
									{t("pages.evaluations.deleteOne")}
								</button>
								<button
									type="button"
									className={classes.danger}
									disabled={blocked || !scenario}
									onClick={() => {
										setConfirm("all");
									}}
								>
									{t("pages.evaluations.deleteAll")}
								</button>
							</div>
						</div>
						{activeReport ? (
							<div
								className={classes.tabs}
								role="tablist"
								aria-label={t("pages.evaluations.title")}
							>
								<button
									type="button"
									role="tab"
									id="evaluation-tab-overview"
									className={classes.tab}
									aria-selected={tab === "overview"}
									aria-controls="evaluation-panel-overview"
									onClick={handleOverviewTab}
								>
									{t("pages.evaluations.overviewTab")}
								</button>
								<button
									type="button"
									role="tab"
									id="evaluation-tab-scores"
									className={classes.tab}
									aria-selected={tab === "scores"}
									aria-controls="evaluation-panel-scores"
									onClick={handleScoresTab}
								>
									{t("pages.evaluations.scoresTab")}
								</button>
							</div>
						) : null}
					</div>
				) : null}
			</header>
			<div
				className={
					tab === "scores"
						? `${classes.body} ${classes.bodyScores}`
						: classes.body
				}
				data-evaluation-scroll=""
			>
				{tab === "overview" ? (
					<div className={classes.bodyFade} aria-hidden="true" />
				) : null}
				{activeReport && tab === "overview" ? (
					<article
						className={classes.overview}
						id="evaluation-panel-overview"
						role="tabpanel"
						aria-labelledby="evaluation-tab-overview"
						data-evaluation-overview=""
					>
						<section>
							<h2 className={classes.sectionTitle}>
								{t("pages.evaluations.summary")}
							</h2>
							{activeReport.summary ? (
								<Reading text={activeReport.summary} />
							) : null}
						</section>
						<div className={classes.stats}>
							<Stat
								label={t("pages.evaluations.modelsEvaluated")}
								value={`${activeReport.stats.scoredModels} / ${activeReport.stats.answeredModels}`}
							/>
							<Stat
								label={t("pages.evaluations.topScore")}
								value={
									activeReport.stats.topCorrectness === null
										? "—"
										: `${formatScore(activeReport.stats.topCorrectness)} (${activeReport.stats.topName})`
								}
							/>
							<Stat
								label={t("pages.evaluations.fastest")}
								value={
									activeReport.stats.fastestTps === null
										? "—"
										: `${formatScore(activeReport.stats.fastestTps)} t/s (${activeReport.stats.fastestName})`
								}
							/>
							<Stat
								label={t("pages.evaluations.totalTime")}
								value={formatTotalTime(activeReport.stats.totalSeconds)}
							/>
							<Stat
								label={t("pages.evaluations.evaluated")}
								value={formatEvaluatedDate(activeReport.stats.evaluated)}
							/>
							<HelpPopover
								label={t("pages.evaluations.statsLabel")}
								title={t("pages.evaluations.statsTitle")}
								align="end"
								variant="stats"
							>
								<ul className={help.list}>
									<HelpLine
										label={t("pages.evaluations.modelsEvaluated")}
										text={t("pages.evaluations.statsHelp.models")}
									/>
									<HelpLine
										label={t("pages.evaluations.topScore")}
										text={t("pages.evaluations.statsHelp.top")}
									/>
									<HelpLine
										label={t("pages.evaluations.fastest")}
										text={t("pages.evaluations.statsHelp.fastest")}
									/>
									<HelpLine
										label={t("pages.evaluations.totalTime")}
										text={t("pages.evaluations.statsHelp.time")}
									/>
									<HelpLine
										label={t("pages.evaluations.evaluated")}
										text={t("pages.evaluations.statsHelp.evaluated")}
									/>
								</ul>
							</HelpPopover>
						</div>
						{activeReport.takeaways.length > 0 ||
						activeReport.practical.length > 0 ? (
							<div className={classes.grid}>
								{activeReport.takeaways.length > 0 ? (
									<section>
										<h2 className={classes.blockTitle}>
											{t("pages.evaluations.takeaways")}
										</h2>
										<ul className={classes.list}>
											{activeReport.takeaways.map((item) => (
												<li key={item}>
													<Reading text={item} />
												</li>
											))}
										</ul>
									</section>
								) : null}
								{activeReport.practical.length > 0 ? (
									<section>
										<h2 className={classes.blockTitle}>
											{t("pages.evaluations.practical")}
										</h2>
										<ul className={classes.list}>
											{activeReport.practical.map((item) => (
												<li key={item}>
													<Reading text={item} />
												</li>
											))}
										</ul>
									</section>
								) : null}
							</div>
						) : null}
						{activeReport.notes.length > 0 ? (
							<section className={classes.notes}>
								<h2 className={classes.blockTitle}>
									{t("pages.evaluations.notes")}
								</h2>
								<ul className={classes.list}>
									{activeReport.notes.map((item) => (
										<li key={item}>
											<Reading text={item} />
										</li>
									))}
								</ul>
							</section>
						) : null}
					</article>
				) : null}
				{tab === "overview" ? (
					<div className={classes.bodyFadeBottom} aria-hidden="true" />
				) : null}
				{activeReport && tab === "scores" ? (
					<div
						className={classes.scoreBlock}
						id="evaluation-panel-scores"
						role="tabpanel"
						aria-labelledby="evaluation-tab-scores"
						data-evaluation-scores=""
					>
						<ScoreHeading query={query} onQuery={handleQuery} />
						<ScoreTable
							scenario={activeReport.scenario}
							rows={rows}
							peaks={peaks}
							selected={selection}
							sortColumn={sortColumn}
							sortDirection={sortDirection}
							onSort={handleSort}
							onToggle={handleToggle}
						/>
					</div>
				) : null}
			</div>
			{activeReport ? (
				<ScoreFooter
					shown={rows.length}
					total={activeReport.rows.length}
					modelLabel={activeReport.model}
					requests={activeReport.usageRequests}
					tokens={activeReport.usageTokens}
				/>
			) : null}
			{confirm ? (
				<BenchmarkDialog
					title={
						confirm === "one"
							? t("pages.evaluations.deleteOneTitle")
							: t("pages.evaluations.deleteAllTitle")
					}
					body={
						confirm === "one"
							? t("pages.evaluations.deleteOneBody", {
									name: activeReport?.name ?? "",
									model: modelLabel,
								})
							: t("pages.evaluations.deleteAllBody", {
									name: activeReport?.name ?? displayName,
								})
					}
					confirmLabel={t("pages.evaluations.deleteConfirm")}
					cancelLabel={t("pages.evaluations.cancel")}
					onConfirm={() => {
						void handleDelete();
					}}
					onCancel={() => {
						setConfirm(null);
					}}
				/>
			) : null}
		</div>
	);
};

const Reading = ({ text }: { text: string }) => {
	return (
		<Typography className={classes.reading}>
			<Markdown>{text}</Markdown>
		</Typography>
	);
};

const evaluationScroller = (): HTMLElement | null => {
	const body = document.querySelector("[data-evaluation-scroll]");
	if (!(body instanceof HTMLElement)) {
		return null;
	}
	return body;
};

const Stat = ({ label, value }: { label: string; value: string }) => {
	return (
		<div className={classes.stat}>
			<span className={classes.statLabel}>{label}</span>
			<span className={classes.statValue}>{value}</span>
		</div>
	);
};

const HelpLine = ({ label, text }: { label: string; text: string }) => {
	return (
		<li className={help.item}>
			<span className={help.key}>{label}</span>
			{" — "}
			{text}
		</li>
	);
};

const pinLabel = (index: EvaluationIndex | null, ref: PinRef): string => {
	const scenario = index?.scenarios.find(
		(item) => item.scenario === ref.scenario,
	);
	const name = scenario?.name ?? ref.scenario ?? "";
	return `${name} · ${ref.model ?? ""}`;
};
