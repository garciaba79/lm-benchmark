import { Typography } from "@mantine/core";
import { Markdown } from "@tanstack/markdown/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import type { ScenarioDetail } from "shared/types";
import { usePageChrome } from "../../code/pageChrome.tsx";
import { reportScenarioFailure } from "../../code/scenarioFailure.ts";
import {
	scenarioEditPath,
	scenarioListPath,
} from "../../code/scenarioPaths.ts";
import { loadScenario, markScenarioDeleted } from "../../code/scenariosApi.ts";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { ScenarioDialog } from "./ScenarioDialog.tsx";
import { formatContextSize } from "./scenarioForm.ts";
import classes from "./scenarios.module.css";

export const ScenarioDetailPage = () => {
	const { id } = useParams();
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { setCrumbLabel } = usePageChrome();
	const running = useRunningJob();
	const dataReady = useDataReady();
	const [detail, setDetail] = useState<ScenarioDetail | null | undefined>(
		undefined,
	);
	const [failed, setFailed] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const [busy, setBusy] = useState(false);
	const writesEnabled = !running && dataReady === true && !busy;

	const reloadDetail = useCallback((): void => {
		setDetail(undefined);
		setFailed(false);
		setConfirming(false);
		if (!id) {
			setDetail(null);
			return;
		}
		loadScenario(id)
			.then((next) => {
				setDetail(next);
			})
			.catch(() => {
				setFailed(true);
				setDetail(null);
			});
	}, [id]);

	useEffect(() => {
		reloadDetail();
	}, [reloadDetail]);
	useReloadWhenReady(dataReady, reloadDetail);

	useEffect(() => {
		if (!detail) {
			setCrumbLabel(null);
			return;
		}
		setCrumbLabel(detail.name || detail.scenario);
		return () => {
			setCrumbLabel(null);
		};
	}, [detail, setCrumbLabel]);

	const handleEdit = (): void => {
		if (!detail || !writesEnabled || !detail.active) {
			return;
		}
		navigate(scenarioEditPath(detail.id));
	};

	const handleConfirm = (): void => {
		if (!detail || !writesEnabled) {
			return;
		}
		setBusy(true);
		void markScenarioDeleted(detail.id)
			.then(() => {
				navigate(scenarioListPath());
			})
			.catch(() => {
				reportScenarioFailure(t("pages.scenario.deleteFailed"));
				setBusy(false);
				setConfirming(false);
			});
	};

	if (detail === undefined) {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenario.loading")}</p>
			</div>
		);
	}

	if (!detail) {
		const notice = failed
			? t("pages.scenario.unavailable")
			: t("pages.scenario.missing");
		return (
			<div className={classes.page}>
				<p className={classes.status}>{notice}</p>
			</div>
		);
	}

	const context =
		detail.contextSize == null
			? t("pages.scenario.notSet")
			: t("pages.scenario.contextValue", {
					count: formatContextSize(detail.contextSize),
				});

	return (
		<div className={`${classes.page} ${classes.narrow}`}>
			<div className={classes.detailTop}>
				<header className={classes.header}>
					<div>
						<h1 className={classes.title}>{detail.name}</h1>
						<p className={classes.path}>{detail.path}</p>
					</div>
					{detail.active ? (
						<div className={classes.headerActions}>
							<button
								type="button"
								className={classes.secondary}
								disabled={!writesEnabled}
								onClick={handleEdit}
							>
								{t("pages.scenario.edit")}
							</button>
							<button
								type="button"
								className={classes.dangerOutline}
								disabled={!writesEnabled}
								onClick={() => {
									setConfirming(true);
								}}
							>
								{t("pages.scenario.delete")}
							</button>
						</div>
					) : null}
				</header>
				{detail.description ? (
					<p className={classes.subtitle}>{detail.description}</p>
				) : null}
			</div>
			<section className={classes.section} aria-labelledby="system-prompt">
				<h2 id="system-prompt" className={classes.sectionTitle}>
					{t("pages.scenario.systemPrompt")}
				</h2>
				{detail.systemPrompt ? (
					<p className={classes.readingPlain}>{detail.systemPrompt}</p>
				) : (
					<p className={classes.status}>{t("pages.scenario.noSystemPrompt")}</p>
				)}
			</section>
			<section className={classes.section} aria-labelledby="scenario-context">
				<h2 id="scenario-context" className={classes.sectionTitle}>
					{t("pages.scenario.context")}
				</h2>
				<p
					className={
						detail.contextSize == null ? classes.status : classes.contextValue
					}
				>
					{context}
				</p>
			</section>
			<section className={classes.section} aria-labelledby="questions">
				<div className={classes.sectionHead}>
					<h2 id="questions" className={classes.sectionTitle}>
						{t("pages.scenario.questions")}
					</h2>
					<span className={classes.caption}>
						{t("pages.scenario.questionCount", {
							count: detail.questions.length,
						})}
					</span>
				</div>
				{detail.questions.length > 0 ? (
					<ol className={classes.questions}>
						{detail.questions.map((question) => (
							<li key={question.number} className={classes.question}>
								<span className={classes.questionNumber}>
									{question.number}.
								</span>
								<Typography className={classes.questionBody}>
									<Markdown>{question.text}</Markdown>
								</Typography>
							</li>
						))}
					</ol>
				) : (
					<p className={classes.status}>{t("pages.scenario.noQuestions")}</p>
				)}
			</section>
			{confirming ? (
				<ScenarioDialog
					title={t("pages.scenario.deleteTitle")}
					body={t("pages.scenario.deleteBody")}
					confirmLabel={t("pages.scenario.delete")}
					cancelLabel={t("pages.scenario.cancel")}
					danger
					onConfirm={handleConfirm}
					onCancel={() => {
						setConfirming(false);
					}}
				/>
			) : null}
		</div>
	);
};
