import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useBlocker, useNavigate } from "react-router-dom";
import {
	loadScenarioPrompt,
	saveScenarioPrompt,
} from "../../code/scenarioPromptApi.ts";
import { reportScenarioPromptFailure } from "../../code/scenarioPromptFailure.ts";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { ScenarioPromptDialog } from "./ScenarioPromptDialog.tsx";
import classes from "./scenarioPrompt.module.css";

interface PendingLeave {
	action: string;
	pathname: string;
	search: string;
	hash: string;
}

export const ScenarioPromptEditPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const running = useRunningJob();
	const dataReady = useDataReady();
	const [phase, setPhase] = useState<"loading" | "ready" | "unavailable">(
		"loading",
	);
	const phaseRef = useRef(phase);
	phaseRef.current = phase;
	const [draft, setDraft] = useState("");
	const [baseline, setBaseline] = useState("");
	const [cancelOpen, setCancelOpen] = useState(false);
	const leaveMode = useRef<"save" | "discard">("save");
	const saving = useRef(false);
	const pendingLeave = useRef<PendingLeave | null>(null);
	const replaceRef = useRef<(pending: PendingLeave) => void>(() => {});
	const draftRef = useRef(draft);
	const baselineRef = useRef(baseline);
	draftRef.current = draft;
	baselineRef.current = baseline;
	const dirty = phase === "ready" && draft !== baseline;
	const dirtyRef = useRef(dirty);
	dirtyRef.current = dirty;
	const saveRef = useRef<() => Promise<boolean>>(async () => false);
	const writesEnabled = !running && dataReady === true;
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	const blocker = useBlocker(
		({ currentLocation, nextLocation, historyAction }) => {
			if (leaveMode.current === "discard") {
				return false;
			}
			if (currentLocation.pathname === nextLocation.pathname) {
				return false;
			}
			pendingLeave.current = {
				action: historyAction,
				pathname: nextLocation.pathname,
				search: nextLocation.search,
				hash: nextLocation.hash,
			};
			if (historyAction === "POP") {
				return dirtyRef.current;
			}
			return true;
		},
	);

	const reloadPrompt = useCallback((): void => {
		setPhase("loading");
		loadScenarioPrompt()
			.then((next) => {
				setDraft(next);
				setBaseline(next);
				setPhase("ready");
			})
			.catch(() => {
				setPhase("unavailable");
			});
	}, []);

	useEffect(() => {
		reloadPrompt();
	}, [reloadPrompt]);
	useReloadWhenReady(dataReady, () => {
		if (phaseRef.current === "unavailable") {
			reloadPrompt();
		}
	});

	useEffect(() => {
		if (phase !== "ready") {
			return;
		}
		textareaRef.current?.focus();
	}, [phase]);

	useEffect(() => {
		if (!dirty) {
			return;
		}
		const handleUnload = (event: BeforeUnloadEvent): void => {
			event.preventDefault();
			event.returnValue = "";
		};
		window.addEventListener("beforeunload", handleUnload);
		return () => {
			window.removeEventListener("beforeunload", handleUnload);
		};
	}, [dirty]);

	useEffect(() => {
		if (blocker.state !== "blocked") {
			return;
		}
		if (saving.current) {
			return;
		}
		const pending = pendingLeave.current;
		if (!dirtyRef.current) {
			if (!pending || pending.action === "POP") {
				blocker.proceed();
				return;
			}
			replaceRef.current(pending);
			return;
		}
		void saveRef.current().then((ok) => {
			if (blocker.state !== "blocked") {
				return;
			}
			if (!ok) {
				blocker.reset();
				return;
			}
			const next = pendingLeave.current;
			if (!next || next.action === "POP") {
				blocker.proceed();
				return;
			}
			replaceRef.current(next);
		});
	}, [blocker]);

	const saveAndLeave = async (): Promise<boolean> => {
		if (saving.current) {
			return false;
		}
		if (draftRef.current === baselineRef.current) {
			return true;
		}
		saving.current = true;
		try {
			const saved = await saveScenarioPrompt(draftRef.current);
			setDraft(saved);
			setBaseline(saved);
			return true;
		} catch (error) {
			const message =
				error instanceof Error && error.message
					? error.message
					: t("pages.scenarioPrompt.saveFailed");
			reportScenarioPromptFailure(message);
			return false;
		} finally {
			saving.current = false;
		}
	};
	saveRef.current = saveAndLeave;

	const replaceEditor = (pending: PendingLeave): void => {
		leaveMode.current = "discard";
		if (blocker.state === "blocked") {
			blocker.reset();
		}
		if (pending.pathname === "/scenario-prompt" && historyIndex() > 0) {
			navigate(-1);
			return;
		}
		navigate(
			{
				pathname: pending.pathname,
				search: pending.search,
				hash: pending.hash,
			},
			{ replace: true },
		);
	};
	replaceRef.current = replaceEditor;

	const discardAndLeave = (): void => {
		leaveMode.current = "discard";
		if (historyIndex() > 0) {
			navigate(-1);
			return;
		}
		navigate("/scenario-prompt", { replace: true });
	};

	const handleCancel = (): void => {
		if (!dirty) {
			discardAndLeave();
			return;
		}
		setCancelOpen(true);
	};

	const handleClear = (): void => {
		setDraft("");
		textareaRef.current?.focus();
	};

	if (phase === "loading") {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenarioPrompt.loading")}</p>
			</div>
		);
	}

	if (phase === "unavailable") {
		return (
			<div className={classes.page}>
				<p className={classes.status}>
					{t("pages.scenarioPrompt.unavailable")}
				</p>
			</div>
		);
	}

	return (
		<>
			<div className={classes.page}>
				<header className={classes.header}>
					<div>
						<h1 className={classes.title}>
							{t("pages.scenarioPrompt.editTitle")}
						</h1>
						<p className={classes.subtitle}>
							{t("pages.scenarioPrompt.description")}
						</p>
					</div>
					<div className={classes.headerActions}>
						<button
							type="button"
							className={classes.secondary}
							onClick={handleCancel}
						>
							{t("pages.scenarioPrompt.cancel")}
						</button>
					</div>
				</header>
				<section
					className={classes.section}
					aria-label={t("pages.scenarioPrompt.editorLabel")}
				>
					<label className={classes.field}>
						<span className={classes.label}>
							{t("pages.scenarioPrompt.systemPrompt")}
						</span>
						<textarea
							ref={textareaRef}
							className={classes.textarea}
							value={draft}
							disabled={!writesEnabled}
							placeholder={t("pages.scenarioPrompt.placeholder")}
							onChange={(event) => {
								setDraft(event.target.value);
							}}
						/>
					</label>
					<div className={classes.hintRow}>
						<p className={classes.hint}>{t("pages.scenarioPrompt.hint")}</p>
						<button
							type="button"
							className={classes.clear}
							disabled={!writesEnabled}
							onClick={handleClear}
						>
							{t("pages.scenarioPrompt.clear")}
						</button>
					</div>
				</section>
			</div>
			{cancelOpen ? (
				<ScenarioPromptDialog
					title={t("pages.scenarioPrompt.cancelTitle")}
					body={t("pages.scenarioPrompt.cancelBody")}
					confirmLabel={t("pages.scenarioPrompt.yes")}
					cancelLabel={t("pages.scenarioPrompt.no")}
					onConfirm={() => {
						setCancelOpen(false);
						discardAndLeave();
					}}
					onCancel={() => {
						setCancelOpen(false);
					}}
				/>
			) : null}
		</>
	);
};

const historyIndex = (): number => {
	const state = window.history.state as { idx?: number } | null;
	if (!state || typeof state.idx !== "number") {
		return 0;
	}
	return state.idx;
};
