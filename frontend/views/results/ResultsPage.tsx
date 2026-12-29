import { Typography } from "@mantine/core";
import { Markdown } from "@tanstack/markdown/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import type {
	PinRef,
	ResultIndex,
	ResultTurnView,
	ResultView,
} from "shared/types";
import { reportConsoleError } from "../../code/consoleReport.ts";
import { evaluationPath } from "../../code/evaluationChoices.ts";
import { usePageChrome } from "../../code/pageChrome.tsx";
import { resultPath, resultsPath } from "../../code/resultPaths.ts";
import {
	deleteScenarioResults,
	deleteStoredResult,
	loadResultIndex,
	loadResultView,
} from "../../code/resultsApi.ts";
import { scenarioDetailPath } from "../../code/scenarioPaths.ts";
import { PinBar } from "../../components/PinBar.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { usePins } from "../../hooks/usePins.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { BenchmarkDialog } from "../benchmark/BenchmarkDialog.tsx";
import {
	findScenario,
	findScenarioByKey,
	formatContextUsed,
	formatFinishedDate,
	formatInference,
	formatSpeed,
	formatTotalTime,
	formatTurnStats,
	optionLabel,
	preferredEvaluation,
} from "./formatResult.ts";
import classes from "./results.module.css";

export const ResultsPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const params = useParams();
	const { setCrumbLabel, setCrumbTrail } = usePageChrome();
	const scenarioId = decodeParam(params.scenarioId);
	const modelId = decodeParam(params.modelId);
	const routed = Boolean(scenarioId && modelId);
	const running = useRunningJob();
	const dataReady = useDataReady(false);
	const { status } = useSettingsStatus();
	const [index, setIndex] = useState<ResultIndex | null>(null);
	const [indexError, setIndexError] = useState(false);
	const [result, setResult] = useState<ResultView | null>(null);
	const [resultMissing, setResultMissing] = useState(false);
	const [confirm, setConfirm] = useState<"one" | "all" | null>(null);
	const blocked = running || dataReady !== true;

	const loadIndex = useCallback((): void => {
		setIndexError(false);
		void loadResultIndex()
			.then((next) => {
				setIndex(next);
			})
			.catch(() => {
				setIndex(null);
				setIndexError(true);
			});
	}, []);

	useEffect(() => {
		loadIndex();
	}, [loadIndex]);

	useEffect(() => {
		if (routed || !index) {
			return;
		}
		if (!index.newest) {
			return;
		}
		navigate(resultPath(index.newest.scenarioId, index.newest.modelId), {
			replace: true,
		});
	}, [routed, index, navigate]);

	const reloadResult = useCallback((): void => {
		if (!routed) {
			setResult(null);
			setResultMissing(false);
			return;
		}
		setResultMissing(false);
		void loadResultView(scenarioId, modelId)
			.then((next) => {
				setResult(next);
				setResultMissing(next === null);
			})
			.catch(() => {
				setResult(null);
				setResultMissing(true);
			});
	}, [routed, scenarioId, modelId]);

	useEffect(() => {
		reloadResult();
	}, [reloadResult]);
	useReloadWhenReady(dataReady, () => {
		loadIndex();
		reloadResult();
	});

	const scenario = findScenario(index?.scenarios ?? [], scenarioId);
	const models = scenario?.models ?? [];
	const selectedModel = models.find((item) => item.id === modelId) ?? null;
	const modelKey = selectedModel?.key ?? activeResultKey(result, modelId);
	const modelIndex = models.findIndex((item) => item.id === modelId);
	const evaluation = preferredEvaluation(
		scenario?.evaluations ?? [],
		status?.evaluation.providerId ?? "",
		status?.evaluation.model.trim() ?? "",
	);
	const activeResult =
		result && result.id === scenarioId && result.modelId === modelId
			? result
			: null;
	const displayName =
		activeResult?.displayName || selectedModel?.displayName || modelId;
	const scenarioName = activeResult?.name || scenario?.name || scenarioId;

	useEffect(() => {
		if (!routed) {
			setCrumbTrail([]);
			setCrumbLabel(null);
			return;
		}
		const trail: string[] = [];
		if (scenarioName && scenarioName !== scenarioId) {
			trail.push(scenarioName);
		}
		if (displayName && displayName !== modelId) {
			trail.push(displayName);
		}
		setCrumbTrail(trail);
		setCrumbLabel(displayName && displayName !== modelId ? displayName : null);
		return () => {
			setCrumbTrail([]);
			setCrumbLabel(null);
		};
	}, [
		routed,
		scenarioName,
		scenarioId,
		displayName,
		modelId,
		setCrumbLabel,
		setCrumbTrail,
	]);

	const openPair = (nextScenarioId: string, nextModelId: string): void => {
		navigate(resultPath(nextScenarioId, nextModelId));
	};

	const handleScenario = (nextScenarioId: string): void => {
		const next = findScenario(index?.scenarios ?? [], nextScenarioId);
		if (!next || next.models.length === 0) {
			return;
		}
		const keep = next.models.some((item) => item.id === modelId);
		const nextModelId = keep ? modelId : (next.models[0]?.id ?? "");
		if (!nextModelId) {
			return;
		}
		openPair(next.id, nextModelId);
	};

	const handleModel = (nextModelId: string): void => {
		if (!scenarioId || !nextModelId) {
			return;
		}
		openPair(scenarioId, nextModelId);
	};

	const previous = modelIndex > 0 ? (models[modelIndex - 1] ?? null) : null;
	const next =
		modelIndex >= 0 && modelIndex < models.length - 1
			? (models[modelIndex + 1] ?? null)
			: null;

	const reloadIndex = async (): Promise<ResultIndex | null> => {
		try {
			const next = await loadResultIndex();
			setIndex(next);
			setIndexError(false);
			return next;
		} catch (error) {
			setIndex(null);
			setIndexError(true);
			reportConsoleError(error);
			return null;
		}
	};

	const scenarioKey = activeResult?.scenario || scenario?.scenario || "";

	const handleDelete = async (): Promise<void> => {
		if (!confirm || !scenarioKey) {
			return;
		}
		const mode = confirm;
		setConfirm(null);
		try {
			if (mode === "one") {
				if (!modelKey) {
					return;
				}
				await deleteStoredResult({ scenario: scenarioKey, key: modelKey });
			} else {
				await deleteScenarioResults(scenarioKey);
			}
			const next = await reloadIndex();
			const destination = next?.newest;
			if (!destination) {
				navigate(resultsPath(), { replace: true });
				return;
			}
			navigate(resultPath(destination.scenarioId, destination.modelId), {
				replace: true,
			});
		} catch (error) {
			reportConsoleError(error);
		}
	};

	const currentRef = (): PinRef | null => {
		if (!scenarioKey || !modelKey) {
			return null;
		}
		return { scenario: scenarioKey, key: modelKey };
	};

	const pins = usePins({
		kind: "result",
		current: currentRef,
		label: (ref) => pinLabel(index, ref),
		open: (ref) => {
			if (!ref.scenario || !ref.key) {
				return;
			}
			const pinned = findScenarioByKey(index?.scenarios ?? [], ref.scenario);
			const pinnedModel = pinned?.models.find((item) => item.key === ref.key);
			if (!pinned || !pinnedModel) {
				return;
			}
			navigate(resultPath(pinned.id, pinnedModel.id));
		},
		exists: (ref) => {
			if (!index) {
				return "unknown";
			}
			return index.scenarios.some(
				(item) =>
					item.scenario === ref.scenario &&
					item.models.some((model) => model.key === ref.key),
			);
		},
		scroll: {
			read: pageScroll,
			write: writePageScroll,
		},
	});

	const handlePin = (): void => {
		const ref = currentRef();
		if (!ref || blocked || !activeResult) {
			return;
		}
		if (pins.pinned) {
			pins.unpin(ref);
			return;
		}
		pins.pin();
	};

	const pinClass = pins.pinned
		? `${classes.secondary} ${classes.pinned}`
		: classes.secondary;

	const turns = useMemo(
		() =>
			transcriptTurns(
				activeResult?.messages ?? [],
				Boolean(activeResult?.systemPrompt),
			),
		[activeResult],
	);
	const finished = formatFinishedDate(activeResult?.finished ?? null);
	const totalTime = formatTotalTime(activeResult?.totalSeconds ?? null);
	const avgSpeed = formatSpeed(activeResult?.avgTps ?? null);
	const contextUsed = formatContextUsed(
		activeResult?.contextUsed ?? null,
		activeResult?.contextLength ?? null,
	);
	const inference = formatInference(activeResult?.inference ?? null);
	const showEmpty =
		indexError ||
		resultMissing ||
		(!routed && index !== null && index.newest === null);
	const emptyText = indexError
		? t("pages.results.unavailable")
		: t("pages.results.empty");

	return (
		<div className={classes.page}>
			<div>
				<h1 className={classes.title}>{t("pages.results.title")}</h1>
				<p className={classes.subtitle}>{t("pages.results.description")}</p>
			</div>
			<PinBar
				pins={pins.pins}
				ready={pins.ready}
				onOpen={pins.openPin}
				onUnpin={pins.unpin}
				onClear={pins.clear}
			/>
			<div className={classes.selectorBar}>
				<div className={classes.selectorTop}>
					<label className={classes.selectField}>
						<span className={classes.selectLabel}>
							{t("pages.results.scenario")}
						</span>
						<select
							className={classes.select}
							value={scenario?.id ?? ""}
							disabled={!index || index.scenarios.length === 0}
							onChange={(event) => {
								handleScenario(event.target.value);
							}}
						>
							{scenario ? null : <option value="">{""}</option>}
							{(index?.scenarios ?? []).map((item) => (
								<option key={item.id} value={item.id}>
									{optionLabel(item.name, item.scenario)}
								</option>
							))}
						</select>
					</label>
					<label className={classes.selectField}>
						<span className={classes.selectLabel}>
							{t("pages.results.model")}
						</span>
						<select
							className={classes.select}
							value={selectedModel ? modelId : ""}
							disabled={models.length === 0}
							onChange={(event) => {
								handleModel(event.target.value);
							}}
						>
							{selectedModel ? null : <option value="">{""}</option>}
							{models.map((item) => (
								<option key={item.id} value={item.id}>
									{optionLabel(item.displayName, item.key)}
								</option>
							))}
						</select>
					</label>
				</div>
				<div className={classes.selectorBottom}>
					<div className={classes.actionsLeft}>
						<button
							type="button"
							className={classes.secondary}
							disabled={!previous}
							onClick={() => {
								if (previous && scenarioId) {
									openPair(scenarioId, previous.id);
								}
							}}
						>
							<ChevronLeft size={14} strokeWidth={1.65} aria-hidden />
							{t("pages.results.previous")}
						</button>
						<button
							type="button"
							className={classes.secondary}
							disabled={!next}
							onClick={() => {
								if (next && scenarioId) {
									openPair(scenarioId, next.id);
								}
							}}
						>
							{t("pages.results.next")}
							<ChevronRight size={14} strokeWidth={1.65} aria-hidden />
						</button>
						{scenario?.id ? (
							<Link
								className={classes.secondary}
								to={scenarioDetailPath(scenario.id)}
							>
								{t("pages.results.viewScenario")}
								<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
							</Link>
						) : (
							<button type="button" className={classes.secondary} disabled>
								{t("pages.results.viewScenario")}
								<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
							</button>
						)}
						{evaluation && scenario?.id ? (
							<Link
								className={classes.secondary}
								to={evaluationPath(
									scenario.id,
									evaluation.provider,
									evaluation.model,
								)}
							>
								{t("pages.results.viewEvaluation")}
								<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
							</Link>
						) : null}
						<button
							type="button"
							className={pinClass}
							aria-pressed={pins.pinned}
							disabled={blocked || !activeResult}
							onClick={handlePin}
						>
							{t("pages.results.pin")}
							<Pin size={14} strokeWidth={1.65} aria-hidden />
						</button>
					</div>
					<div className={classes.actionsRight}>
						<button
							type="button"
							className={classes.danger}
							disabled={blocked || !activeResult}
							onClick={() => {
								setConfirm("one");
							}}
						>
							{t("pages.results.deleteOne")}
						</button>
						<button
							type="button"
							className={classes.danger}
							disabled={blocked || !scenario}
							onClick={() => {
								setConfirm("all");
							}}
						>
							{t("pages.results.deleteAll")}
						</button>
					</div>
				</div>
			</div>
			{activeResult ? (
				<>
					<section
						className={classes.stats}
						aria-label={t("pages.results.stats")}
					>
						{finished ? (
							<div className={classes.statsRow}>
								<Stat label={t("pages.results.finished")} value={finished} />
							</div>
						) : null}
						{totalTime || avgSpeed || contextUsed || inference ? (
							<div className={classes.statsRow}>
								{totalTime ? (
									<Stat
										label={t("pages.results.totalTime")}
										value={totalTime}
									/>
								) : null}
								{avgSpeed ? (
									<Stat label={t("pages.results.avgSpeed")} value={avgSpeed} />
								) : null}
								{contextUsed ? (
									<Stat
										label={t("pages.results.contextUsed")}
										value={contextUsed}
									/>
								) : null}
								{inference ? (
									<Stat
										label={t("pages.results.inference")}
										value={inference}
									/>
								) : null}
							</div>
						) : null}
					</section>
					<article
						className={classes.transcript}
						aria-label={t("pages.results.transcript")}
					>
						{activeResult.systemPrompt ? (
							<section className={classes.turn}>
								<div className={classes.turnHeader}>
									<span className={classes.turnRole}>
										{t("pages.results.system")}
									</span>
								</div>
								<Reading text={activeResult.systemPrompt} />
							</section>
						) : null}
						{turns.map((turn) => (
							<TurnBlock
								key={turn.id}
								turn={turn}
								displayName={displayName}
								divided={turn.divided}
							/>
						))}
					</article>
				</>
			) : null}
			{showEmpty && !activeResult ? (
				<p className={classes.empty}>{emptyText}</p>
			) : null}
			{confirm ? (
				<BenchmarkDialog
					title={
						confirm === "one"
							? t("pages.results.deleteOneTitle")
							: t("pages.results.deleteAllTitle")
					}
					body={
						confirm === "one"
							? t("pages.results.deleteOneBody", {
									scenario: scenarioName,
									model: displayName,
								})
							: t("pages.results.deleteAllBody", {
									scenario: scenarioName,
								})
					}
					confirmLabel={t("pages.results.deleteConfirm")}
					cancelLabel={t("pages.results.cancel")}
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

interface TranscriptTurn {
	id: string;
	role: "user" | "assistant";
	number: number;
	content: string;
	statsLine: string | null;
	divided: boolean;
}

const transcriptTurns = (
	messages: readonly ResultTurnView[],
	hasSystem: boolean,
): TranscriptTurn[] => {
	const turns: TranscriptTurn[] = [];
	let number = 0;
	for (const [index, message] of messages.entries()) {
		if (message.role === "user") {
			number += 1;
			turns.push({
				id: `${index}-user`,
				role: "user",
				number,
				content: message.content,
				statsLine: null,
				divided: hasSystem || turns.length > 0,
			});
			continue;
		}
		if (number === 0) {
			number = 1;
		}
		turns.push({
			id: `${index}-assistant`,
			role: "assistant",
			number,
			content: message.content,
			statsLine: message.statsLine,
			divided: false,
		});
	}
	return turns;
};

const TurnBlock = ({
	turn,
	displayName,
	divided,
}: {
	turn: TranscriptTurn;
	displayName: string;
	divided: boolean;
}) => {
	const { t } = useTranslation();
	const stats = formatTurnStats(turn.statsLine);
	const roleClass =
		turn.role === "assistant"
			? `${classes.turnRole} ${classes.turnRoleAssistant}`
			: classes.turnRole;
	const blockClass = divided
		? `${classes.turn} ${classes.turnDivided}`
		: classes.turn;
	const label =
		turn.role === "user"
			? t("pages.results.turnPrompt", { number: turn.number })
			: t("pages.results.turnModel", {
					number: turn.number,
					name: displayName,
				});

	return (
		<section className={blockClass}>
			<div className={classes.turnHeader}>
				<span className={roleClass}>{label}</span>
				{turn.role === "assistant" && stats ? (
					<span className={classes.turnStats}>{stats}</span>
				) : null}
			</div>
			<Reading text={turn.content} />
		</section>
	);
};

const Reading = ({ text }: { text: string }) => {
	return (
		<Typography className={classes.reading}>
			<Markdown>{text}</Markdown>
		</Typography>
	);
};

const Stat = ({ label, value }: { label: string; value: string }) => {
	return (
		<div className={classes.stat}>
			<span className={classes.statLabel}>{label}</span>
			<span className={classes.statValue}>{value}</span>
		</div>
	);
};

const pinLabel = (index: ResultIndex | null, ref: PinRef): string => {
	const scenario = findScenarioByKey(
		index?.scenarios ?? [],
		ref.scenario ?? "",
	);
	const name = scenario?.name ?? ref.scenario ?? "";
	return `${name} · ${ref.key ?? ""}`;
};

const activeResultKey = (
	result: ResultView | null,
	modelId: string,
): string => {
	if (!result || result.modelId !== modelId) {
		return "";
	}
	return result.key;
};

const pageScroll = (): number => {
	const main = document.querySelector("main");
	if (!(main instanceof HTMLElement)) {
		return 0;
	}
	return main.scrollTop;
};

const writePageScroll = (position: number): void => {
	const main = document.querySelector("main");
	if (main instanceof HTMLElement) {
		main.scrollTop = position;
	}
};

const decodeParam = (value: string | undefined): string => {
	const raw = value ?? "";
	try {
		return decodeURIComponent(raw);
	} catch {
		return raw;
	}
};
