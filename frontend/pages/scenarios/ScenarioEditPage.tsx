import {
	ChevronDown,
	ChevronRight,
	GripVertical,
	Plus,
	RefreshCw,
	X,
} from "lucide-react";
import {
	type ChangeEvent,
	type DragEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import type {
	InferenceOption,
	InferenceOptionsPayload,
	ScenarioDetail,
	ScenarioDraft,
} from "shared/types";
import { usePageChrome } from "../../code/pageChrome.tsx";
import {
	loadInferenceOptions,
	loadScenario,
	saveScenario,
} from "../../code/scenariosApi.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import {
	commitInference,
	draftFromDetail,
	fieldLabel,
	fieldsFor,
	moveItem,
	overridesDiffer,
	payloadOf,
	questionPreview,
	selectedAfterMove,
	selectedAfterRemove,
	serializeDraft,
	valueMatchesDefault,
} from "./scenarioForm.ts";
import classes from "./scenarios.module.css";

const saveDelayMs = 800;

interface RemovedQuestion {
	id: number;
	text: string;
	index: number;
}

export const ScenarioEditPage = () => {
	const { id } = useParams();
	return <ScenarioEditor key={id ?? ""} scenarioId={id ?? ""} />;
};

const ScenarioEditor = ({ scenarioId }: { scenarioId: string }) => {
	const { t } = useTranslation();
	const { setCrumbLabel } = usePageChrome();
	const running = useRunningJob();
	const [detail, setDetail] = useState<ScenarioDetail | null | undefined>(
		undefined,
	);
	const [error, setError] = useState<string | null>(null);
	const [draft, setDraft] = useState<ScenarioDraft | null>(null);
	const [selected, setSelected] = useState(-1);
	const [removed, setRemoved] = useState<RemovedQuestion[]>([]);
	const [options, setOptions] = useState<InferenceOptionsPayload>({
		available: true,
		options: [],
	});
	const [expanded, setExpanded] = useState(false);
	const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">(
		"saved",
	);
	const [saveError, setSaveError] = useState("");
	const [dragFrom, setDragFrom] = useState<number | null>(null);
	const [resetCount, setResetCount] = useState(0);
	const draftRef = useRef(draft);
	const baseline = useRef("");
	const ready = useRef(false);
	const mounted = useRef(true);
	const inflight = useRef(false);
	const pending = useRef(false);
	const retries = useRef(0);
	const flushRef = useRef<() => Promise<void>>(async () => {});
	const removedId = useRef(0);
	const runningRef = useRef(false);
	draftRef.current = draft;
	runningRef.current = running;

	useEffect(() => {
		let active = true;
		setDetail(undefined);
		setError(null);
		ready.current = false;
		if (!scenarioId) {
			setDetail(null);
			return;
		}
		loadScenario(scenarioId)
			.then((loaded) => {
				if (!active) {
					return;
				}
				if (!loaded) {
					setDetail(null);
					return;
				}
				const next = draftFromDetail(loaded);
				baseline.current = serializeDraft(next);
				ready.current = true;
				setDraft(next);
				setSelected(next.questions.length > 0 ? 0 : -1);
				setExpanded(loaded.inference === "custom");
				setDetail(loaded);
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
	}, [scenarioId]);

	useEffect(() => {
		// This editor remounts when the scenario id changes.
		let active = true;
		loadInferenceOptions()
			.then((payload) => {
				if (active) {
					setOptions(payload);
				}
			})
			.catch(() => {
				if (active) {
					setOptions({ available: false, options: [] });
				}
			});
		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		const label = draft?.name.trim() || detail?.name || null;
		setCrumbLabel(label);
		return () => {
			setCrumbLabel(null);
		};
	}, [draft?.name, detail?.name, setCrumbLabel]);

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			void flushRef.current();
		};
	}, []);

	useEffect(() => {
		if (!draft || !ready.current || running) {
			return;
		}
		if (serializeDraft(draft) === baseline.current) {
			return;
		}
		const timer = window.setTimeout(() => {
			void flushRef.current();
		}, saveDelayMs);
		return () => {
			window.clearTimeout(timer);
		};
	}, [draft, running]);

	flushRef.current = async () => {
		if (runningRef.current) {
			return;
		}
		const current = draftRef.current;
		if (!scenarioId || !current) {
			return;
		}
		const body = payloadOf(current);
		if (!body.name) {
			if (mounted.current) {
				setSaveStatus("error");
				setSaveError(t("pages.scenarioEdit.nameRequired"));
			}
			return;
		}
		const sent = serializeDraft(current);
		if (sent === baseline.current) {
			return;
		}
		if (inflight.current) {
			pending.current = true;
			return;
		}
		inflight.current = true;
		if (mounted.current) {
			setSaveStatus("saving");
			setSaveError("");
		}
		let ok = false;
		try {
			const saved = await saveScenario(scenarioId, body);
			baseline.current = sent;
			retries.current = 0;
			ok = true;
			if (mounted.current) {
				setDetail(saved);
				setSaveStatus("saved");
			}
		} catch (reason: unknown) {
			if (runningRef.current) {
				if (mounted.current) {
					setSaveStatus("saved");
					setSaveError("");
				}
				return;
			}
			if (retries.current < 1) {
				retries.current += 1;
				pending.current = true;
			} else if (mounted.current) {
				const message = reason instanceof Error ? reason.message : "";
				setSaveStatus("error");
				setSaveError(message || t("pages.scenarioEdit.saveFailed"));
			}
		} finally {
			inflight.current = false;
			const latest = draftRef.current;
			const dirty = latest
				? serializeDraft(latest) !== baseline.current
				: false;
			const again = pending.current || (ok && dirty);
			pending.current = false;
			if (again) {
				void flushRef.current();
			}
		}
	};

	const handleName = (event: ChangeEvent<HTMLInputElement>): void => {
		const name = event.target.value;
		setDraft((current) => (current ? { ...current, name } : current));
	};

	const handleDescription = (event: ChangeEvent<HTMLTextAreaElement>): void => {
		const description = event.target.value;
		setDraft((current) => (current ? { ...current, description } : current));
	};

	const handlePrompt = (event: ChangeEvent<HTMLTextAreaElement>): void => {
		const systemPrompt = event.target.value;
		setDraft((current) => (current ? { ...current, systemPrompt } : current));
	};

	const handleQuestion = (event: ChangeEvent<HTMLTextAreaElement>): void => {
		const text = event.target.value;
		setDraft((current) => {
			if (!current || selected < 0) {
				return current;
			}
			const questions = [...current.questions];
			questions[selected] = text;
			return { ...current, questions };
		});
	};

	const handleAdd = (): void => {
		if (!draft || running) {
			return;
		}
		const index = draft.questions.length;
		setDraft({ ...draft, questions: [...draft.questions, ""] });
		setSelected(index);
	};

	const handleRemove = (index: number): void => {
		if (!draft || running) {
			return;
		}
		const text = draft.questions[index] ?? "";
		const questions = draft.questions.filter((_, item) => item !== index);
		removedId.current += 1;
		const id = removedId.current;
		setRemoved((current) => [{ id, text, index }, ...current]);
		setDraft({ ...draft, questions });
		setSelected(selectedAfterRemove(selected, index, questions.length));
	};

	const handleUndo = (index: number): void => {
		const item = removed[index];
		if (!item || !draft || running) {
			return;
		}
		const questions = [...draft.questions];
		const at = Math.min(Math.max(item.index, 0), questions.length);
		questions.splice(at, 0, item.text);
		setDraft({ ...draft, questions });
		setSelected(at);
		setRemoved(removed.filter((_, itemIndex) => itemIndex !== index));
	};

	const handleDragStart = (
		index: number,
		event: DragEvent<HTMLButtonElement>,
	): void => {
		if (running) {
			event.preventDefault();
			return;
		}
		event.dataTransfer.effectAllowed = "move";
		event.dataTransfer.setData("text/plain", String(index));
		setDragFrom(index);
	};

	const handleDragOver = (event: DragEvent<HTMLButtonElement>): void => {
		event.preventDefault();
	};

	const handleDrop = (index: number): void => {
		if (dragFrom === null || !draft || running) {
			setDragFrom(null);
			return;
		}
		const questions = moveItem(draft.questions, dragFrom, index);
		setDraft({ ...draft, questions });
		setSelected(selectedAfterMove(selected, dragFrom, index));
		setDragFrom(null);
	};

	const handleInference = (option: InferenceOption, raw: string): void => {
		setDraft((current) => {
			if (!current) {
				return current;
			}
			return {
				...current,
				inference: commitInference(current.inference, option, raw),
			};
		});
	};

	const handleReset = (): void => {
		if (running) {
			return;
		}
		setDraft((current) =>
			current ? { ...current, inference: null } : current,
		);
		setResetCount((current) => current + 1);
	};

	const handleToggle = (): void => {
		setExpanded((current) => !current);
	};

	if (detail === undefined || (detail && !draft)) {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.scenarioEdit.loading")}</p>
			</div>
		);
	}

	if (!detail || !draft) {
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

	const saveLabel =
		saveStatus === "saving"
			? t("pages.scenarioEdit.saving")
			: saveStatus === "error"
				? saveError || t("pages.scenarioEdit.saveFailed")
				: t("pages.scenarioEdit.saved");
	const fields = fieldsFor(options.options, draft.inference);
	const custom = overridesDiffer(draft.inference, options.options);
	const selectedText = selected >= 0 ? (draft.questions[selected] ?? "") : "";

	return (
		<div className={`${classes.page} ${classes.narrow}`}>
			<header className={classes.header}>
				<div>
					<h1 className={classes.title}>{t("pages.scenarioEdit.heading")}</h1>
					{running ? (
						<p className={classes.note}>
							{t("pages.scenarioEdit.workflowBusy")}
						</p>
					) : null}
					{detail.used ? (
						<p className={classes.note}>
							{t("pages.scenarioEdit.versionNote", {
								version: detail.version,
								next: detail.version + 1,
							})}
						</p>
					) : null}
				</div>
				<span
					className={
						saveStatus === "error"
							? `${classes.saveState} ${classes.saveError}`
							: classes.saveState
					}
				>
					{saveLabel}
				</span>
			</header>
			<section className={classes.stack} aria-labelledby="scenario-details">
				<h2 id="scenario-details" className={classes.sectionTitle}>
					{t("pages.scenarioEdit.details")}
				</h2>
				<label className={`${classes.field} ${classes.nameField}`}>
					<span className={classes.label}>{t("pages.scenarioEdit.name")}</span>
					<input
						className={classes.input}
						type="text"
						value={draft.name}
						disabled={running}
						onChange={handleName}
					/>
				</label>
				<label className={classes.field}>
					<span className={classes.label}>
						{t("pages.scenarioEdit.description")}
					</span>
					<textarea
						className={classes.textarea}
						rows={2}
						value={draft.description}
						disabled={running}
						onChange={handleDescription}
					/>
				</label>
			</section>
			<section className={classes.stack} aria-labelledby="edit-system-prompt">
				<h2 id="edit-system-prompt" className={classes.sectionTitle}>
					{t("pages.scenario.systemPrompt")}
				</h2>
				<textarea
					className={classes.textarea}
					rows={3}
					aria-label={t("pages.scenarioEdit.systemPrompt")}
					value={draft.systemPrompt}
					disabled={running}
					onChange={handlePrompt}
				/>
			</section>
			<section className={classes.stack} aria-labelledby="edit-questions">
				<div className={classes.sectionHead}>
					<h2 id="edit-questions" className={classes.sectionTitle}>
						{t("pages.scenario.questions")}
					</h2>
					<button
						type="button"
						className={classes.smallButton}
						disabled={running}
						onClick={handleAdd}
					>
						<Plus size={14} strokeWidth={1.65} aria-hidden />
						{t("pages.scenarioEdit.addQuestion")}
					</button>
				</div>
				{removed.map((item, index) => (
					<div key={item.id} className={classes.undo}>
						<p className={classes.undoText}>
							{t("pages.scenarioEdit.removed", {
								number: item.index + 1,
								text:
									questionPreview(item.text) ||
									t("pages.scenarioEdit.emptyQuestion"),
							})}
						</p>
						<button
							type="button"
							className={classes.undoButton}
							disabled={running}
							onClick={() => {
								handleUndo(index);
							}}
						>
							{t("pages.scenarioEdit.undo")}
						</button>
					</div>
				))}
				{draft.questions.length > 0 ? (
					<div className={classes.questionEditor}>
						<div className={classes.questionMenu}>
							{draft.questions.map((question, index) => {
								const active = index === selected;
								const rowClass = active
									? `${classes.questionRow} ${classes.questionRowSelected}`
									: classes.questionRow;
								const pickClass = active
									? `${classes.questionPick} ${classes.questionPickSelected}`
									: classes.questionPick;
								return (
									<div key={questionKey(index)} className={rowClass}>
										<button
											type="button"
											className={pickClass}
											draggable={!running}
											aria-current={active ? "true" : undefined}
											onClick={() => {
												setSelected(index);
											}}
											onDragStart={(event) => {
												handleDragStart(index, event);
											}}
											onDragEnd={() => {
												setDragFrom(null);
											}}
											onDragOver={handleDragOver}
											onDrop={() => {
												handleDrop(index);
											}}
										>
											<GripVertical
												className={classes.grip}
												size={14}
												strokeWidth={1.65}
												aria-hidden
											/>
											<span className={classes.questionIndex}>
												{index + 1}.
											</span>
											<span className={classes.pickText}>
												{questionPreview(question) ||
													t("pages.scenarioEdit.emptyQuestion")}
											</span>
										</button>
										<button
											type="button"
											className={classes.removeQuestion}
											disabled={running}
											aria-label={t("pages.scenarioEdit.removeQuestion", {
												number: index + 1,
											})}
											onClick={() => {
												handleRemove(index);
											}}
										>
											<X size={14} strokeWidth={1.65} aria-hidden />
										</button>
									</div>
								);
							})}
						</div>
						<label className={classes.field}>
							<span className={classes.quietLabel}>
								{t("pages.scenarioEdit.selected", {
									file: `question${selected + 1}.md`,
								})}
							</span>
							<textarea
								className={classes.textarea}
								rows={5}
								value={selectedText}
								disabled={running}
								onChange={handleQuestion}
							/>
						</label>
					</div>
				) : (
					<p className={classes.status}>{t("pages.scenario.noQuestions")}</p>
				)}
			</section>
			<section className={classes.stack} aria-labelledby="edit-inference">
				<div className={classes.sectionHead}>
					<button
						type="button"
						className={classes.inferenceToggle}
						aria-expanded={expanded}
						onClick={handleToggle}
					>
						{expanded ? (
							<ChevronDown size={16} strokeWidth={1.65} aria-hidden />
						) : (
							<ChevronRight size={16} strokeWidth={1.65} aria-hidden />
						)}
						<h2 id="edit-inference" className={classes.sectionTitle}>
							{t("pages.scenario.inference")}
						</h2>
						<span className={classes.caption}>
							{custom
								? t("pages.scenarioEdit.inferenceCustom")
								: t("pages.scenarioEdit.inferenceDefault")}
						</span>
					</button>
					{custom ? (
						<button
							type="button"
							className={classes.smallButton}
							disabled={running}
							onClick={handleReset}
						>
							{t("pages.scenarioEdit.reset")}
						</button>
					) : null}
				</div>
				{!options.available ? (
					<p className={classes.note}>{t("pages.scenarioEdit.lmStudioDown")}</p>
				) : null}
				{expanded ? (
					<InferenceFields
						key={resetCount}
						fields={fields}
						inference={draft.inference}
						locked={running}
						onCommit={handleInference}
					/>
				) : null}
			</section>
		</div>
	);
};

const questionKey = (index: number): string => {
	return `question-${index}`;
};

const InferenceFields = ({
	fields,
	inference,
	locked,
	onCommit,
}: {
	fields: InferenceOption[];
	inference: Record<string, string | number> | null;
	locked: boolean;
	onCommit: (option: InferenceOption, raw: string) => void;
}) => {
	const { t } = useTranslation();
	const [text, setText] = useState<Record<string, string>>({});

	const handleResetValue = (option: InferenceOption): void => {
		if (locked || option.defaultValue === null) {
			return;
		}
		setText((current) => {
			if (!(option.key in current)) {
				return current;
			}
			const next = { ...current };
			delete next[option.key];
			return next;
		});
		onCommit(option, String(option.defaultValue));
	};

	const handleChange = (
		option: InferenceOption,
		event: ChangeEvent<HTMLInputElement>,
	): void => {
		const raw = event.target.value;
		setText((current) => ({ ...current, [option.key]: raw }));
		if (
			option.control === "number" &&
			raw !== "" &&
			!Number.isFinite(Number(raw))
		) {
			return;
		}
		onCommit(option, raw);
	};

	const handleBlur = (option: InferenceOption): void => {
		setText((current) => {
			if (!(option.key in current)) {
				return current;
			}
			const next = { ...current };
			delete next[option.key];
			return next;
		});
	};

	return (
		<div className={classes.inferenceGrid}>
			{fields.map((option) => {
				const stored = inference?.[option.key];
				const fallback =
					stored !== undefined ? stored : (option.defaultValue ?? "");
				const value =
					option.key in text ? (text[option.key] ?? "") : String(fallback);
				const knownDefault = option.defaultValue !== null;
				const matches = knownDefault && valueMatchesDefault(option, value);
				const label = fieldLabel(option.key);
				return (
					<div key={option.key} className={classes.field}>
						<span className={classes.quietLabel}>{label}</span>
						<span className={classes.inferenceControl}>
							<input
								className={
									option.control === "number"
										? `${classes.input} ${classes.numberInput}`
										: classes.input
								}
								type={option.control === "number" ? "number" : "text"}
								aria-label={label}
								step={option.step ?? undefined}
								min={option.min ?? undefined}
								max={option.max ?? undefined}
								value={value}
								disabled={locked}
								onChange={(event) => {
									handleChange(option, event);
								}}
								onBlur={() => {
									handleBlur(option);
								}}
							/>
							{knownDefault ? (
								<button
									type="button"
									className={classes.resetValue}
									disabled={locked || matches}
									aria-label={t("pages.scenarioEdit.resetValue", {
										name: label,
									})}
									onClick={() => {
										handleResetValue(option);
									}}
								>
									<RefreshCw size={14} strokeWidth={1.65} aria-hidden />
								</button>
							) : null}
						</span>
					</div>
				);
			})}
		</div>
	);
};
