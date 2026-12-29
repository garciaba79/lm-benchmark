import type { TFunction } from "i18next";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import type { EvaluationReport } from "shared/types";
import { loadEvaluationReport } from "../../code/evaluationApi.ts";
import { evaluationChoiceLabel } from "../../code/evaluationChoices.ts";
import { itemCount } from "../../code/itemCount.ts";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { ConversationBatch } from "./ConversationBatch.tsx";
import classes from "./conversation.module.css";
import { conversationBatches } from "./conversationBatches.ts";
import { useConversationState } from "./useConversationState.ts";

type Phase = "loading" | "ready" | "missing";

export const ConversationPage = () => {
	const { t } = useTranslation();
	const params = useParams();
	const scenarioId = params.scenarioId ?? "";
	const provider = params.provider ?? "";
	const model = params.model ?? "";
	const dataReady = useDataReady();
	const [phase, setPhase] = useState<Phase>("loading");
	const [report, setReport] = useState<EvaluationReport | null>(null);
	const view = useConversationState(scenarioId, provider, model);
	const bringIntoView = useRef(false);

	const reloadReport = useCallback((): void => {
		if (!scenarioId || !provider || !model) {
			setReport(null);
			setPhase("missing");
			return;
		}
		setPhase("loading");
		setReport(null);
		bringIntoView.current = false;
		void loadEvaluationReport(scenarioId, provider, model)
			.then((next) => {
				if (!next) {
					setPhase("missing");
					return;
				}
				setReport(next);
				setPhase("ready");
			})
			.catch(() => {
				setPhase("missing");
			});
	}, [scenarioId, provider, model]);

	useEffect(() => {
		reloadReport();
	}, [reloadReport]);
	useReloadWhenReady(dataReady, reloadReport);

	const batches = useMemo(
		() => conversationBatches(report?.messages ?? []),
		[report],
	);
	const selected = batches.some((batch) => batch.number === view.batch)
		? view.batch
		: (batches[0]?.number ?? view.batch);
	const visible = batches.find((batch) => batch.number === selected) ?? null;

	useEffect(() => {
		if (phase !== "ready" || batches.length === 0) {
			return;
		}
		if (batches.some((batch) => batch.number === view.batch)) {
			return;
		}
		view.setBatch(batches[0]?.number ?? 1);
	}, [phase, batches, view.batch, view.setBatch]);

	useEffect(() => {
		if (!bringIntoView.current || !visible) {
			return;
		}
		bringIntoView.current = false;
		const root = document.querySelector("main");
		const node = document.getElementById(
			`conversation-batch-${visible.number}`,
		);
		if (!(root instanceof HTMLElement) || !node) {
			return;
		}
		const limit = root.getBoundingClientRect().top + 64;
		if (node.getBoundingClientRect().top < limit) {
			node.scrollIntoView({ block: "start" });
		}
	}, [visible]);

	const handleSelect = (number: number): void => {
		if (number === view.batch) {
			return;
		}
		bringIntoView.current = true;
		view.setBatch(number);
	};

	if (phase === "missing") {
		return (
			<p className={classes.muted}>
				{t("pages.evaluations.conversationUnavailable")}
			</p>
		);
	}
	if (!report || phase !== "ready") {
		return null;
	}

	const title = report.name || report.scenario;
	const subtitle = evaluationChoiceLabel(report.provider, report.model);
	const activeNumber = visible?.number ?? selected;

	return (
		<div className={classes.page}>
			<header className={classes.header}>
				<h1 className={classes.title}>{title}</h1>
				<p className={classes.subtitle}>{subtitle}</p>
				<p className={classes.totals}>{totalsLine(batches, report, t)}</p>
			</header>
			{batches.length > 0 ? (
				<nav
					className={classes.nav}
					aria-label={t("pages.evaluations.conversationNavLabel")}
				>
					<div className={classes.navGroup}>
						<span className={classes.navLabel}>
							{t("pages.evaluations.conversationNav")}
						</span>
						<div className={classes.navButtons}>
							{batches.map((batch) => {
								const current = batch.number === activeNumber;
								const buttonClass = current
									? `${classes.navButton} ${classes.navButtonActive}`
									: classes.navButton;
								return (
									<button
										key={batch.number}
										type="button"
										className={buttonClass}
										aria-current={current ? "true" : undefined}
										onClick={() => {
											handleSelect(batch.number);
										}}
									>
										{batch.number}
									</button>
								);
							})}
						</div>
					</div>
				</nav>
			) : null}
			{visible ? (
				<div className={classes.list}>
					<ConversationBatch
						key={visible.number}
						batch={visible}
						total={batches.length}
						isOpen={view.isOpen}
						onToggle={view.toggle}
					/>
				</div>
			) : null}
		</div>
	);
};

const totalsLine = (
	batches: readonly { modelCount: number }[],
	report: EvaluationReport,
	translate: TFunction,
): string => {
	const summed = batches.reduce((sum, batch) => sum + batch.modelCount, 0);
	const modelTotal =
		report.stats.scoredModels > 0 ? report.stats.scoredModels : summed;
	const parts: string[] = [];
	if (modelTotal > 0) {
		parts.push(
			itemCount(
				modelTotal,
				"pages.evaluations.conversationModelOne",
				"pages.evaluations.conversationModels",
				translate,
			),
		);
	}
	parts.push(
		itemCount(
			batches.length,
			"pages.evaluations.conversationBatchOne",
			"pages.evaluations.conversationBatches",
			translate,
		),
	);
	const prompt = tokenCount(report.usagePromptTokens);
	const completion = tokenCount(report.usageCompletionTokens);
	if (prompt !== null && completion !== null) {
		parts.push(
			translate("pages.evaluations.conversationPromptTokens", {
				count: prompt.toLocaleString("en-US"),
			}),
			translate("pages.evaluations.conversationCompletionTokens", {
				count: completion.toLocaleString("en-US"),
			}),
		);
	}
	return parts.join(" · ");
};

const tokenCount = (value: number | null | undefined): number | null => {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		return null;
	}
	return value;
};
