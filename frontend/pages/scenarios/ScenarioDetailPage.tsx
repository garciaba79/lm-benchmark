import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import type { ScenarioDetail } from "shared/types";
import { usePageChrome } from "../../code/pageChrome.tsx";
import {
	scenarioEditPath,
	scenarioListPath,
} from "../../code/scenarioPaths.ts";
import { loadScenario, markScenarioDeleted } from "../../code/scenariosApi.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { formatInference } from "./scenarioForm.ts";
import classes from "./scenarios.module.css";

export const ScenarioDetailPage = () => {
	const { id } = useParams();
	const { pathname } = useLocation();
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { setCrumbLabel } = usePageChrome();
	const running = useRunningJob();
	const [detail, setDetail] = useState<ScenarioDetail | null | undefined>(
		undefined,
	);
	const [error, setError] = useState<string | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [busy, setBusy] = useState(false);
	const [actionError, setActionError] = useState("");

	useEffect(() => {
		let active = true;
		setDetail(undefined);
		setError(null);
		setConfirming(false);
		if (!id) {
			setDetail(null);
			return;
		}
		loadScenario(id)
			.then((next) => {
				if (active) {
					setDetail(next);
				}
			})
			.catch((reason: unknown) => {
				if (!active) {
					return;
				}
				setError(reason instanceof Error ? reason.message : "");
				setDetail(null);
			});
		return () => {
			active = false;
		};
	}, [id]);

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

	const handleDelete = (): void => {
		setActionError("");
		setConfirming(true);
	};

	const handleCancel = (): void => {
		setConfirming(false);
	};

	const handleConfirm = (): void => {
		if (!detail) {
			return;
		}
		setBusy(true);
		setActionError("");
		void markScenarioDeleted(detail.scenario)
			.then(() => {
				navigate(scenarioListPath(pathname));
			})
			.catch((reason: unknown) => {
				setActionError(reason instanceof Error ? reason.message : "");
				setBusy(false);
			});
	};

	const handleEdit = (): void => {
		if (!detail || running) {
			return;
		}
		navigate(scenarioEditPath(pathname, detail.scenario));
	};

	if (detail === undefined) {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenario.loading")}</p>
			</div>
		);
	}

	if (!detail) {
		const notice =
			error === null
				? t("pages.scenario.missing")
				: error || t("pages.scenario.unavailable");
		return (
			<div className={classes.page}>
				<p className={classes.status}>{notice}</p>
			</div>
		);
	}

	const promptCount =
		detail.questions.length === 1
			? t("pages.scenario.promptsOne", { count: 1 })
			: t("pages.scenario.prompts", { count: detail.questions.length });
	const settings = formatInference(detail.inferenceValues);
	const locked = running || busy;

	return (
		<div className={`${classes.page} ${classes.narrow}`}>
			<header className={classes.header}>
				<div>
					<div className={classes.heading}>
						<h1 className={classes.title}>{detail.name}</h1>
						<span className={classes.chip}>v{detail.version}</span>
					</div>
					{detail.description ? (
						<p className={classes.description}>{detail.description}</p>
					) : null}
				</div>
				<div className={classes.headerActions}>
					<button
						type="button"
						className={classes.secondary}
						disabled={locked}
						onClick={handleDelete}
					>
						{t("pages.scenarios.delete")}
					</button>
					<button
						type="button"
						className={classes.button}
						disabled={locked}
						onClick={handleEdit}
					>
						{t("pages.scenario.edit")}
					</button>
				</div>
			</header>
			{confirming ? (
				<div className={classes.confirm}>
					<p className={classes.confirmText}>
						{t("pages.scenarios.confirmDelete", {
							name: detail.name,
							days: detail.retentionDays,
						})}
					</p>
					<button
						type="button"
						className={classes.confirmButton}
						disabled={locked}
						onClick={handleConfirm}
					>
						{t("pages.scenarios.delete")}
					</button>
					<button
						type="button"
						className={classes.cancelButton}
						disabled={locked}
						onClick={handleCancel}
					>
						{t("pages.scenarios.cancel")}
					</button>
				</div>
			) : null}
			{actionError ? <p className={classes.error}>{actionError}</p> : null}
			<section className={classes.section} aria-labelledby="system-prompt">
				<h2 id="system-prompt" className={classes.sectionTitle}>
					{t("pages.scenario.systemPrompt")}
				</h2>
				<div className={classes.reading}>
					{detail.systemPrompt ? (
						detail.systemPrompt
					) : (
						<span className={classes.muted}>
							{t("pages.scenario.noSystemPrompt")}
						</span>
					)}
				</div>
			</section>
			<section className={classes.section} aria-labelledby="questions">
				<div className={classes.sectionHead}>
					<h2 id="questions" className={classes.sectionTitle}>
						{t("pages.scenario.questions")}
					</h2>
					<span className={classes.caption}>{promptCount}</span>
				</div>
				{detail.questions.length > 0 ? (
					<ol className={classes.questions}>
						{detail.questions.map((question) => (
							<li key={question.file} className={classes.question}>
								<span className={classes.questionNumber}>
									{question.number}.
								</span>
								<span className={classes.questionText}>{question.text}</span>
								<span className={classes.questionFile}>{question.file}</span>
							</li>
						))}
					</ol>
				) : (
					<p className={classes.status}>{t("pages.scenario.noQuestions")}</p>
				)}
			</section>
			<section className={classes.section} aria-labelledby="inference">
				<div className={classes.inferenceLine}>
					<div>
						<h2 id="inference" className={classes.sectionTitle}>
							{t("pages.scenario.inference")}
						</h2>
						<p className={classes.inferenceText}>
							{detail.inference === "custom" ? (
								<>
									{t("pages.scenario.inferenceCustom")}{" "}
									<span className={classes.mono}>{settings}</span>
								</>
							) : (
								t("pages.scenario.inferenceDefault")
							)}
						</p>
					</div>
					<span className={classes.caption}>
						{t("pages.scenario.savedWith", { version: detail.version })}
					</span>
				</div>
			</section>
		</div>
	);
};
