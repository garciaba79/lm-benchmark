import { Typography } from "@mantine/core";
import { Markdown } from "@tanstack/markdown/react";
import {
	ArrowUpRight,
	ChevronLeft,
	ChevronRight,
	MessageSquare,
	Pin,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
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
	choiceValue,
	conversationPath,
	defaultEvaluationChoice,
	evaluationChoiceLabel,
	evaluationPath,
	parseChoiceValue,
	savedEvaluationChoices,
} from "../../code/evaluationChoices.ts";
import help from "../../components/HelpPopover.module.css";
import { HelpPopover } from "../../components/HelpPopover.tsx";
import { PinBar } from "../../components/PinBar.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { usePins } from "../../hooks/usePins.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { BenchmarkDialog } from "../benchmark/BenchmarkDialog.tsx";
import classes from "./evaluations.module.css";
import {
	readEvaluationQuery,
	readEvaluationScroll,
	readEvaluationSelection,
	reportSelectionKey,
	writeEvaluationQuery,
	writeEvaluationScroll,
	writeEvaluationSelection,
} from "./evaluationsState.ts";
import {
	filterScoreRows,
	formatEvaluatedDate,
	formatScore,
	formatTotalTime,
	scorePeaks,
	toggleScoreKey,
} from "./formatReport.ts";
import { ScoreFooter, ScoreHeading, ScoreTable } from "./ScoreTable.tsx";

export const EvaluationsPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const params = useParams();
	const scenarioId = params.scenarioId ?? "";
	const provider = params.provider ?? "";
	const model = params.model ?? "";
	const routed = Boolean(scenarioId && provider && model);
	const { status } = useSettingsStatus();
	const running = useRunningJob();
	const dataReady = useDataReady(false);
	const [index, setIndex] = useState<EvaluationIndex | null>(null);
	const [indexError, setIndexError] = useState(false);
	const [report, setReport] = useState<EvaluationReport | null>(null);
	const [reportMissing, setReportMissing] = useState(false);
	const [query, setQuery] = useState(readEvaluationQuery);
	const [selected, setSelected] = useState<string[]>([]);
	const [confirm, setConfirm] = useState<"one" | "all" | null>(null);

	useEffect(() => {
		let active = true;
		setIndexError(false);
		void loadEvaluationIndex()
			.then((next) => {
				if (active) {
					setIndex(next);
				}
			})
			.catch(() => {
				if (!active) {
					return;
				}
				setIndex(null);
				setIndexError(true);
			});
		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		if (!routed) {
			setReport(null);
			setReportMissing(false);
			return;
		}
		let active = true;
		setReportMissing(false);
		void loadEvaluationReport(scenarioId, provider, model)
			.then((next) => {
				if (!active) {
					return;
				}
				setReport(next);
				setReportMissing(next === null);
			})
			.catch(() => {
				if (!active) {
					return;
				}
				setReport(null);
				setReportMissing(true);
			});
		return () => {
			active = false;
		};
	}, [routed, scenarioId, provider, model]);

	useEffect(() => {
		if (!routed) {
			return;
		}
		const key = reportSelectionKey(scenarioId, provider, model);
		setSelected(readEvaluationSelection(key));
	}, [routed, scenarioId, provider, model]);

	useEffect(() => {
		if (routed || !index?.newest) {
			return;
		}
		navigate(
			evaluationPath(
				index.newest.scenarioId,
				index.newest.provider,
				index.newest.model,
			),
			{ replace: true },
		);
	}, [routed, index, navigate]);

	useLayoutEffect(() => {
		const main = evaluationScroller();
		if (main) {
			main.scrollTop = readEvaluationScroll();
		}
		return () => {
			const current = evaluationScroller();
			if (current) {
				writeEvaluationScroll(current.scrollTop);
			}
		};
	}, []);

	const choices = savedEvaluationChoices(status);
	const scenario = index?.scenarios.find((item) => item.id === scenarioId);
	const businessKey = report?.scenario ?? scenario?.scenario ?? "";
	const modelOptions = modelOptionList(choices, provider, model);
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
	const rows = report ? filterScoreRows(report.rows, query) : [];
	const peaks = scorePeaks(report?.rows ?? []);
	const selection = new Set(selected);

	const reloadIndex = async (): Promise<EvaluationIndex | null> => {
		try {
			const next = await loadEvaluationIndex();
			setIndex(next);
			setIndexError(false);
			return next;
		} catch (error) {
			setIndexError(true);
			reportConsoleError(error);
			return null;
		}
	};

	const openReport = (
		id: string,
		nextProvider: string,
		nextModel: string,
	): void => {
		navigate(evaluationPath(id, nextProvider, nextModel));
	};

	const handleScenario = (id: string): void => {
		const next = index?.scenarios.find((item) => item.id === id);
		if (!next) {
			return;
		}
		const same = next.pairs.find(
			(pair) => pair.provider === provider && pair.model === model,
		);
		if (same) {
			openReport(next.id, same.provider, same.model);
			return;
		}
		const preferred = defaultEvaluationChoice(choices, status);
		const saved = next.pairs.find(
			(pair) =>
				pair.provider === preferred?.provider && pair.model === preferred.model,
		);
		const pair = saved ?? next.pairs[0];
		if (!pair) {
			return;
		}
		openReport(next.id, pair.provider, pair.model);
	};

	const handleModel = (value: string): void => {
		const parsed = parseChoiceValue(value);
		if (!parsed || !scenarioId) {
			return;
		}
		openReport(scenarioId, parsed.provider, parsed.model);
	};

	const handleQuery = (value: string): void => {
		setQuery(value);
		writeEvaluationQuery(value);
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
			openReport(match.id, ref.provider, ref.model);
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

	const modelLabel = evaluationChoiceLabel(
		report?.provider || provider,
		report?.model || model,
	);
	const previous = reportIndex > 0 ? reports[reportIndex - 1] : null;
	const next =
		reportIndex >= 0 && reportIndex < reports.length - 1
			? reports[reportIndex + 1]
			: null;

	return (
		<div className={classes.page}>
			<div className={classes.top}>
				<div>
					<h1 className={classes.title}>{t("pages.evaluations.title")}</h1>
					<p className={classes.description}>
						{t("pages.evaluations.description")}
					</p>
				</div>
				<PinBar
					pins={pins.pins}
					ready={pins.ready}
					onOpen={pins.openPin}
					onUnpin={pins.unpin}
					onClear={pins.clear}
				/>
				{indexError ? (
					<p className={classes.muted}>
						{t("pages.evaluations.listUnavailable")}
					</p>
				) : null}
				{index && index.scenarios.length === 0 ? (
					<p className={classes.muted}>
						{t("pages.evaluations.noEvaluations")}
					</p>
				) : null}
				{index && index.scenarios.length > 0 ? (
					<div className={classes.selector}>
						<div className={classes.selectorTop}>
							<div className={classes.fieldRow}>
								<label className={classes.field}>
									<span className={classes.fieldLabel}>
										{t("pages.evaluations.scenario")}
									</span>
									<select
										className={classes.select}
										value={scenarioId}
										onChange={(event) => {
											handleScenario(event.target.value);
										}}
									>
										{index.scenarios.map((item) => (
											<option key={item.id} value={item.id}>
												{item.name} ({item.scenario})
											</option>
										))}
									</select>
								</label>
								<label className={classes.field}>
									<span className={classes.fieldLabel}>
										{t("pages.evaluations.evaluationModel")}
									</span>
									<select
										className={classes.select}
										aria-label={t("pages.evaluations.evaluationModel")}
										value={
											provider && model ? choiceValue(provider, model) : ""
										}
										onChange={(event) => {
											handleModel(event.target.value);
										}}
									>
										{modelOptions.map((option) => (
											<option
												key={choiceValue(option.provider, option.model)}
												value={choiceValue(option.provider, option.model)}
											>
												{option.label}
											</option>
										))}
									</select>
								</label>
							</div>
							<div className={classes.actions}>
								<button
									type="button"
									className={classes.danger}
									disabled={blocked || !report}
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
						<div className={classes.selectorBottom}>
							<button
								type="button"
								className={classes.secondary}
								disabled={!businessKey}
								onClick={() => {
									pins.pin();
								}}
							>
								{t("pages.evaluations.pin")}
								<Pin size={14} strokeWidth={1.65} aria-hidden />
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
							{report ? (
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
								className={`${classes.secondary} ${classes.previous}`}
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
						</div>
					</div>
				) : null}
				{reportMissing ? (
					<p className={classes.muted}>{t("pages.evaluations.empty")}</p>
				) : null}
				{report ? (
					<>
						<article
							className={classes.overview}
							aria-label={t("pages.evaluations.summary")}
						>
							<section>
								<h2 className={classes.sectionTitle}>
									{t("pages.evaluations.summary")}
								</h2>
								{report.summary ? <Reading text={report.summary} /> : null}
							</section>
							<div className={classes.stats}>
								<div className={classes.statItems}>
									<Stat
										label={t("pages.evaluations.modelsEvaluated")}
										value={`${report.stats.scoredModels} / ${report.stats.answeredModels}`}
									/>
									<Stat
										label={t("pages.evaluations.topScore")}
										value={
											report.stats.topCorrectness === null
												? "—"
												: `${formatScore(report.stats.topCorrectness)} (${report.stats.topName})`
										}
									/>
									<Stat
										label={t("pages.evaluations.fastest")}
										value={
											report.stats.fastestTps === null
												? "—"
												: `${formatScore(report.stats.fastestTps)} t/s (${report.stats.fastestName})`
										}
									/>
									<Stat
										label={t("pages.evaluations.totalTime")}
										value={formatTotalTime(report.stats.totalSeconds)}
									/>
									<Stat
										label={t("pages.evaluations.evaluated")}
										value={formatEvaluatedDate(report.stats.evaluated)}
									/>
								</div>
								<div className={classes.statHelp}>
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
							</div>
							<div className={classes.grid}>
								{report.takeaways.length > 0 ? (
									<section>
										<h2 className={classes.blockTitle}>
											{t("pages.evaluations.takeaways")}
										</h2>
										<ul className={classes.list}>
											{report.takeaways.map((item) => (
												<li key={item}>
													<Reading text={item} />
												</li>
											))}
										</ul>
									</section>
								) : null}
								{report.practical.length > 0 ? (
									<section>
										<h2 className={classes.blockTitle}>
											{t("pages.evaluations.practical")}
										</h2>
										<ul className={classes.list}>
											{report.practical.map((item) => (
												<li key={item}>
													<Reading text={item} />
												</li>
											))}
										</ul>
									</section>
								) : null}
							</div>
							{report.notes.length > 0 ? (
								<section className={classes.notes}>
									<h2 className={classes.blockTitle}>
										{t("pages.evaluations.notes")}
									</h2>
									<ul className={classes.list}>
										{report.notes.map((item) => (
											<li key={item}>
												<Reading text={item} />
											</li>
										))}
									</ul>
								</section>
							) : null}
						</article>
						<ScoreHeading query={query} onQuery={handleQuery} />
					</>
				) : null}
			</div>
			{report ? (
				<ScoreTable
					scenarioId={report.id}
					rows={rows}
					peaks={peaks}
					selected={selection}
					onToggle={handleToggle}
				/>
			) : null}
			{report ? (
				<ScoreFooter
					shown={rows.length}
					total={report.rows.length}
					modelLabel={report.model}
					requests={report.usageRequests}
					tokens={report.usageTokens}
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
									name: report?.name ?? "",
									model: modelLabel,
								})
							: t("pages.evaluations.deleteAllBody", {
									name: report?.name ?? "",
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
	const main = document.querySelector("main");
	if (!(main instanceof HTMLElement)) {
		return null;
	}
	return main;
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

const modelOptionList = (
	choices: ReturnType<typeof savedEvaluationChoices>,
	provider: string,
	model: string,
): { provider: string; model: string; label: string }[] => {
	const options = choices.map((choice) => ({
		provider: choice.provider,
		model: choice.model,
		label: choice.label,
	}));
	if (!provider || !model) {
		return options;
	}
	const known = options.some(
		(option) => option.provider === provider && option.model === model,
	);
	if (known) {
		return options;
	}
	return [
		...options,
		{
			provider,
			model,
			label: evaluationChoiceLabel(provider, model),
		},
	];
};

const pinLabel = (index: EvaluationIndex | null, ref: PinRef): string => {
	const scenario = index?.scenarios.find(
		(item) => item.scenario === ref.scenario,
	);
	const name = scenario?.name ?? ref.scenario ?? "";
	return `${name} · ${ref.model ?? ""}`;
};
