import { Typography } from "@mantine/core";
import { Markdown } from "@tanstack/markdown/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { hasMarkdown } from "../../code/markdown.ts";
import { loadScenarioPrompt } from "../../code/scenarioPromptApi.ts";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import classes from "./scenarioPrompt.module.css";

export const ScenarioPromptPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const running = useRunningJob();
	const dataReady = useDataReady();
	const [prompt, setPrompt] = useState<string | undefined>(undefined);
	const [failed, setFailed] = useState(false);
	const writesEnabled = !running && dataReady === true;

	const reloadPrompt = useCallback((): void => {
		setPrompt(undefined);
		setFailed(false);
		loadScenarioPrompt()
			.then((next) => {
				setPrompt(next);
			})
			.catch(() => {
				setFailed(true);
				setPrompt("");
			});
	}, []);

	useEffect(() => {
		reloadPrompt();
	}, [reloadPrompt]);
	useReloadWhenReady(dataReady, reloadPrompt);

	const handleEdit = (): void => {
		if (!writesEnabled) {
			return;
		}
		navigate("/scenario-prompt/edit");
	};

	if (prompt === undefined) {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenarioPrompt.loading")}</p>
			</div>
		);
	}

	if (failed) {
		return (
			<div className={classes.page}>
				<p className={classes.status}>
					{t("pages.scenarioPrompt.unavailable")}
				</p>
			</div>
		);
	}

	const trimmed = prompt.trim();
	const empty = trimmed.length === 0;
	const markdown = !empty && hasMarkdown(prompt);

	return (
		<div className={classes.page}>
			<header className={classes.header}>
				<div>
					<h1 className={classes.title}>{t("pages.scenarioPrompt.title")}</h1>
					<p className={classes.subtitle}>
						{t("pages.scenarioPrompt.description")}
					</p>
				</div>
				<div className={classes.headerActions}>
					<button
						type="button"
						className={classes.secondary}
						disabled={!writesEnabled}
						onClick={handleEdit}
					>
						{t("pages.scenarioPrompt.edit")}
					</button>
				</div>
			</header>
			<section
				className={classes.section}
				aria-label={t("pages.scenarioPrompt.promptLabel")}
			>
				{empty ? (
					<p className={classes.status}>{t("pages.scenarioPrompt.empty")}</p>
				) : markdown ? (
					<Typography className={classes.markdown}>
						<Markdown>{prompt}</Markdown>
					</Typography>
				) : (
					<p className={classes.plain}>{prompt}</p>
				)}
			</section>
		</div>
	);
};
