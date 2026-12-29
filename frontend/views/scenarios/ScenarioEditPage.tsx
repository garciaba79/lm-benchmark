import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	matchPath,
	useBlocker,
	useLocation,
	useNavigate,
	useParams,
} from "react-router-dom";
import type { ScenarioCategory, ScenarioDraft } from "shared/types";
import { usePageChrome } from "../../code/pageChrome.tsx";
import { reportScenarioFailure } from "../../code/scenarioFailure.ts";
import {
	scenarioDetailPath,
	scenarioListPath,
} from "../../code/scenarioPaths.ts";
import { loadScenarioPrompt } from "../../code/scenarioPromptApi.ts";
import {
	createScenario,
	loadCategories,
	loadScenario,
	saveScenario,
} from "../../code/scenariosApi.ts";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { ScenarioDialog } from "./ScenarioDialog.tsx";
import { ScenarioForm } from "./ScenarioForm.tsx";
import {
	contextRawFrom,
	draftFromDetail,
	draftSignature,
	emptyDraft,
	isDestructiveChange,
	payloadOf,
} from "./scenarioForm.ts";
import classes from "./scenarios.module.css";

interface PendingLeave {
	action: string;
	pathname: string;
	search: string;
	hash: string;
}

export const ScenarioEditPage = () => {
	const { id } = useParams();
	const { pathname } = useLocation();
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { setCrumbLabel } = usePageChrome();
	const running = useRunningJob();
	const dataReady = useDataReady();
	const adding = Boolean(
		matchPath({ path: "/scenarios/add", end: true }, pathname),
	);
	const [phase, setPhase] = useState<
		"loading" | "ready" | "missing" | "inactive" | "unavailable"
	>("loading");
	const phaseRef = useRef(phase);
	phaseRef.current = phase;
	const [draft, setDraft] = useState<ScenarioDraft>(emptyDraft());
	const [contextRaw, setContextRaw] = useState("");
	const [baseline, setBaseline] = useState(() =>
		draftSignature(emptyDraft(), ""),
	);
	const [baseDraft, setBaseDraft] = useState<ScenarioDraft>(emptyDraft());
	const [savedKey, setSavedKey] = useState<{
		scenario: string;
		name: string;
		category: string;
	} | null>(null);
	const [categories, setCategories] = useState<ScenarioCategory[]>([]);
	const [extras, setExtras] = useState<string[]>([]);
	const [hidden, setHidden] = useState<string[]>([]);
	const [showRequired, setShowRequired] = useState(false);
	const [cancelOpen, setCancelOpen] = useState(false);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [leaveOpen, setLeaveOpen] = useState(false);
	const leaveMode = useRef<"save" | "discard">("save");
	const saving = useRef(false);
	const staying = useRef(false);
	const pendingLeave = useRef<PendingLeave | null>(null);
	const replaceRef = useRef<(pending: PendingLeave) => void>(() => {});
	const draftRef = useRef(draft);
	const contextRef = useRef(contextRaw);
	const baseRef = useRef(baseDraft);
	const addingRef = useRef(adding);
	const idRef = useRef(id ?? "");
	draftRef.current = draft;
	contextRef.current = contextRaw;
	baseRef.current = baseDraft;
	addingRef.current = adding;
	idRef.current = id ?? "";
	const dirty =
		phase === "ready" && draftSignature(draft, contextRaw) !== baseline;
	const dirtyRef = useRef(dirty);
	dirtyRef.current = dirty;
	const saveRef = useRef<() => Promise<boolean>>(async () => false);
	const writesEnabled = !running && dataReady === true;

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

	useEffect(() => {
		if (!adding) {
			return;
		}
		let active = true;
		setPhase("loading");
		loadScenarioPrompt()
			.then((prompt) => {
				if (!active) {
					return;
				}
				const next = { ...emptyDraft(), systemPrompt: prompt };
				setDraft(next);
				setContextRaw("");
				setBaseDraft(next);
				setBaseline(draftSignature(next, ""));
				setPhase("ready");
			})
			.catch(() => {
				if (!active) {
					return;
				}
				const next = emptyDraft();
				setDraft(next);
				setContextRaw("");
				setBaseDraft(next);
				setBaseline(draftSignature(next, ""));
				setPhase("ready");
			});
		return () => {
			active = false;
		};
	}, [adding]);

	const reloadScenario = useCallback((): void => {
		if (adding) {
			return;
		}
		setPhase("loading");
		setShowRequired(false);
		if (!id) {
			setPhase("missing");
			return;
		}
		loadScenario(id)
			.then((detail) => {
				if (!detail) {
					setPhase("missing");
					return;
				}
				if (!detail.active) {
					setPhase("inactive");
					setCrumbLabel(detail.name || detail.scenario);
					return;
				}
				const next = draftFromDetail(detail);
				const raw = contextRawFrom(detail.contextSize);
				setSavedKey({
					scenario: detail.scenario,
					name: detail.name,
					category: detail.category,
				});
				setDraft(next);
				setContextRaw(raw);
				setBaseDraft(next);
				setBaseline(draftSignature(next, raw));
				setPhase("ready");
			})
			.catch(() => {
				setPhase("unavailable");
			});
	}, [adding, id, setCrumbLabel]);

	useEffect(() => {
		reloadScenario();
	}, [reloadScenario]);
	useReloadWhenReady(dataReady, () => {
		if (phaseRef.current === "unavailable") {
			reloadScenario();
		}
	});

	useEffect(() => {
		let active = true;
		const except = adding ? undefined : id;
		loadCategories(except)
			.then((next) => {
				if (active) {
					setCategories(next);
				}
			})
			.catch(() => {
				if (active) {
					setCategories([]);
				}
			});
		return () => {
			active = false;
		};
	}, [adding, id]);

	useEffect(() => {
		return () => {
			setCrumbLabel(null);
		};
	}, [setCrumbLabel]);

	useEffect(() => {
		if (phase !== "ready") {
			return;
		}
		const label = draft.name.trim();
		setCrumbLabel(label || null);
	}, [draft.name, phase, setCrumbLabel]);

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
			staying.current = false;
			return;
		}
		if (leaveOpen || saving.current || staying.current) {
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
		const payload = payloadOf(draftRef.current, contextRef.current);
		if (!payload) {
			setShowRequired(true);
			staying.current = true;
			blocker.reset();
			return;
		}
		if (
			!addingRef.current &&
			isDestructiveChange(baseRef.current, draftRef.current)
		) {
			setLeaveOpen(true);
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
	}, [blocker, leaveOpen]);

	const saveAndLeave = async (): Promise<boolean> => {
		if (saving.current) {
			return false;
		}
		const payload = payloadOf(draftRef.current, contextRef.current);
		if (!payload) {
			setShowRequired(true);
			return false;
		}
		saving.current = true;
		try {
			if (addingRef.current) {
				await createScenario(payload);
			} else {
				await saveScenario(idRef.current, payload);
			}
			return true;
		} catch (error) {
			const message =
				error instanceof Error && error.message
					? error.message
					: t("pages.scenarioEdit.saveFailed");
			reportScenarioFailure(message);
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
		const parent = addingRef.current
			? scenarioListPath()
			: scenarioDetailPath(idRef.current);
		if (pending.pathname === parent && historyIndex() > 0) {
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
		const parent = adding ? scenarioListPath() : scenarioDetailPath(id ?? "");
		navigate(parent, { replace: true });
	};

	const handleCancel = (): void => {
		if (!dirty) {
			discardAndLeave();
			return;
		}
		setCancelOpen(true);
	};

	const handleLeaveConfirm = (): void => {
		setLeaveOpen(false);
		void saveAndLeave().then((ok) => {
			if (blocker.state !== "blocked") {
				return;
			}
			if (!ok) {
				blocker.reset();
				return;
			}
			const pending = pendingLeave.current;
			if (!pending || pending.action === "POP") {
				blocker.proceed();
				return;
			}
			replaceRef.current(pending);
		});
	};

	const handleLeaveStay = (): void => {
		staying.current = true;
		setLeaveOpen(false);
		if (blocker.state === "blocked") {
			blocker.reset();
		}
	};

	const handleAddCategory = (name: string): void => {
		setHidden((current) => current.filter((item) => item !== name));
		setExtras((current) => {
			if (current.includes(name)) {
				return current;
			}
			return [...current, name];
		});
		setDraft((current) => ({ ...current, category: name }));
	};

	const handleRemoveCategory = (name: string): void => {
		setExtras((current) => current.filter((item) => item !== name));
		setHidden((current) => {
			if (current.includes(name)) {
				return current;
			}
			return [...current, name];
		});
		setDraft((current) => {
			if (current.category !== name) {
				return current;
			}
			return { ...current, category: "" };
		});
	};

	if (phase === "loading") {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenarioEdit.loading")}</p>
			</div>
		);
	}

	if (phase === "inactive") {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenarioEdit.inactive")}</p>
			</div>
		);
	}

	if (phase === "missing" || phase === "unavailable") {
		const notice =
			phase === "unavailable"
				? t("pages.scenarioEdit.unavailable")
				: t("pages.scenarioEdit.missing");
		return (
			<div className={classes.page}>
				<p className={classes.status}>{notice}</p>
			</div>
		);
	}

	return (
		<>
			<ScenarioForm
				mode={adding ? "add" : "edit"}
				saved={adding ? null : savedKey}
				draft={draft}
				contextRaw={contextRaw}
				categories={categories}
				extras={extras}
				hidden={hidden}
				disabled={!writesEnabled}
				showRequired={showRequired}
				onDraft={setDraft}
				onContextRaw={setContextRaw}
				onAddCategory={handleAddCategory}
				onRemoveCategory={handleRemoveCategory}
				onCancel={handleCancel}
				onDelete={() => {
					if (draft.questions.length === 0) {
						discardAndLeave();
						return;
					}
					setDeleteOpen(true);
				}}
			/>
			{cancelOpen ? (
				<ScenarioDialog
					title={t("pages.scenarioEdit.cancelTitle")}
					body={t("pages.scenarioEdit.cancelBody")}
					confirmLabel={t("pages.scenarioEdit.yes")}
					cancelLabel={t("pages.scenarioEdit.no")}
					onConfirm={() => {
						setCancelOpen(false);
						discardAndLeave();
					}}
					onCancel={() => {
						setCancelOpen(false);
					}}
				/>
			) : null}
			{deleteOpen ? (
				<ScenarioDialog
					title={t("pages.scenarioEdit.deleteTitle")}
					body={t("pages.scenarioEdit.deleteBody")}
					confirmLabel={t("pages.scenarioEdit.yes")}
					cancelLabel={t("pages.scenarioEdit.no")}
					onConfirm={() => {
						setDeleteOpen(false);
						discardAndLeave();
					}}
					onCancel={() => {
						setDeleteOpen(false);
					}}
				/>
			) : null}
			{leaveOpen ? (
				<ScenarioDialog
					title={t("pages.scenarioEdit.leaveTitle")}
					body={t("pages.scenarioEdit.leaveBody")}
					confirmLabel={t("pages.scenarioEdit.saveLeave")}
					cancelLabel={t("pages.scenarioEdit.stay")}
					danger
					onConfirm={handleLeaveConfirm}
					onCancel={handleLeaveStay}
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
