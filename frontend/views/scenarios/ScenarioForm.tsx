import { GripVertical, Plus, Trash2, X } from "lucide-react";
import { type DragEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScenarioCategory, ScenarioDraft } from "shared/types";
import { nextScenarioKey, normalizeCategory, scenarioKey } from "shared/types";
import {
	moveItem,
	parseContextSize,
	questionPreview,
	selectedAfterMove,
	selectedAfterRemove,
} from "./scenarioForm.ts";
import classes from "./scenarios.module.css";

interface RemovedQuestion {
	index: number;
	text: string;
}

interface ScenarioFormProps {
	mode: "add" | "edit";
	saved: { scenario: string; name: string; category: string } | null;
	draft: ScenarioDraft;
	contextRaw: string;
	categories: ScenarioCategory[];
	extras: string[];
	hidden: string[];
	disabled: boolean;
	showRequired: boolean;
	onDraft: (draft: ScenarioDraft) => void;
	onContextRaw: (value: string) => void;
	onAddCategory: (name: string) => void;
	onRemoveCategory: (name: string) => void;
	onCancel: () => void;
	onDelete: () => void;
}

export const ScenarioForm = ({
	mode,
	saved,
	draft,
	contextRaw,
	categories,
	extras,
	hidden,
	disabled,
	showRequired,
	onDraft,
	onContextRaw,
	onAddCategory,
	onRemoveCategory,
	onCancel,
	onDelete,
}: ScenarioFormProps) => {
	const { t } = useTranslation();
	const [selected, setSelected] = useState(0);
	const [removed, setRemoved] = useState<RemovedQuestion[]>([]);
	const [categoryText, setCategoryText] = useState("");
	const [categoryOpen, setCategoryOpen] = useState(false);
	const [dragIndex, setDragIndex] = useState<number | null>(null);

	useEffect(() => {
		setSelected((current) => {
			if (draft.questions.length === 0) {
				return -1;
			}
			if (current < 0 || current >= draft.questions.length) {
				return 0;
			}
			return current;
		});
	}, [draft.questions.length]);

	const preview = saved
		? nextScenarioKey(saved, draft)
		: scenarioKey(draft.category, draft.name);
	const contextInvalid = parseContextSize(contextRaw) === undefined;
	const nameMissing = showRequired && !draft.name.trim();
	const categoryMissing = showRequired && !normalizeCategory(draft.category);
	const counts = new Map(categories.map((item) => [item.name, item.count]));
	const selectedCategory = normalizeCategory(draft.category);
	const categoryUsed = (counts.get(selectedCategory) ?? 0) > 0;
	const options = categoryOptions(categories, extras, hidden, selectedCategory);
	const latest = removed[removed.length - 1] ?? null;
	const selectedText = selected >= 0 ? (draft.questions[selected] ?? "") : "";

	const handleName = (value: string): void => {
		onDraft({ ...draft, name: value });
	};

	const handleDescription = (value: string): void => {
		onDraft({ ...draft, description: value });
	};

	const handlePrompt = (value: string): void => {
		onDraft({ ...draft, systemPrompt: value });
	};

	const handleCategory = (value: string): void => {
		onDraft({ ...draft, category: value });
	};

	const handleContext = (value: string): void => {
		onContextRaw(value);
		const parsed = parseContextSize(value);
		if (parsed === undefined) {
			return;
		}
		onDraft({ ...draft, contextSize: parsed });
	};

	const handleAddCategory = (): void => {
		const name = normalizeCategory(categoryText);
		if (!name) {
			return;
		}
		onAddCategory(name);
		setCategoryText("");
		setCategoryOpen(false);
	};

	const handleToggleCategory = (): void => {
		setCategoryOpen((open) => {
			if (open) {
				setCategoryText("");
			}
			return !open;
		});
	};

	const handleCancelCategory = (): void => {
		setCategoryText("");
		setCategoryOpen(false);
	};

	const handleRemoveCategory = (): void => {
		if (!selectedCategory || categoryUsed) {
			return;
		}
		onRemoveCategory(selectedCategory);
	};

	const handleAddQuestion = (): void => {
		const questions = [...draft.questions, ""];
		onDraft({ ...draft, questions });
		setSelected(questions.length - 1);
	};

	const handleQuestion = (value: string): void => {
		if (selected < 0) {
			return;
		}
		const questions = draft.questions.map((question, index) => {
			if (index === selected) {
				return value;
			}
			return question;
		});
		onDraft({ ...draft, questions });
	};

	const handleRemove = (index: number): void => {
		const text = draft.questions[index] ?? "";
		const questions = draft.questions.filter((_, item) => item !== index);
		onDraft({ ...draft, questions });
		setRemoved((current) => [...current, { index, text }]);
		setSelected((current) =>
			selectedAfterRemove(current, index, questions.length),
		);
	};

	const handleUndo = (): void => {
		const item = removed[removed.length - 1];
		if (!item) {
			return;
		}
		const questions = [...draft.questions];
		const index = Math.min(item.index, questions.length);
		questions.splice(index, 0, item.text);
		onDraft({ ...draft, questions });
		setRemoved((current) => current.slice(0, -1));
		setSelected(index);
	};

	const handleDrop = (to: number): void => {
		const from = dragIndex;
		setDragIndex(null);
		if (from === null) {
			return;
		}
		const questions = moveItem(draft.questions, from, to);
		onDraft({ ...draft, questions });
		setSelected((current) => selectedAfterMove(current, from, to));
	};

	const handleDragStart = (
		index: number,
		event: DragEvent<HTMLButtonElement>,
	): void => {
		setDragIndex(index);
		event.dataTransfer.effectAllowed = "move";
		event.dataTransfer.setData("text/plain", String(index));
	};

	const removeTitle = categoryUsed
		? t("pages.scenarioEdit.categoryInUse")
		: undefined;
	const questionLabel =
		selected >= 0
			? t("pages.scenarioEdit.selected", { number: selected + 1 })
			: t("pages.scenario.questions");

	return (
		<div className={classes.editorPage}>
			<header className={`${classes.header} ${classes.editorHeader}`}>
				<div>
					<h1 className={classes.title}>
						{mode === "add"
							? t("pages.scenarioEdit.addHeading")
							: t("pages.scenarioEdit.heading")}
					</h1>
					<p className={preview ? classes.path : classes.pathEmpty}>
						{preview ?? t("pages.scenarioEdit.pathEmpty")}
					</p>
				</div>
				<div className={classes.headerActions}>
					{mode === "add" ? (
						<button
							type="button"
							className={classes.dangerOutline}
							onClick={onDelete}
						>
							{t("pages.scenarioEdit.cancel")}
						</button>
					) : (
						<button
							type="button"
							className={classes.secondary}
							onClick={onCancel}
						>
							{t("pages.scenarioEdit.cancel")}
						</button>
					)}
				</div>
			</header>
			{disabled ? (
				<p className={classes.note}>{t("pages.scenarioEdit.locked")}</p>
			) : null}
			<label className={classes.field}>
				<span className={classes.label}>
					{t("pages.scenarioEdit.name")}
					<span className={classes.requiredMark} aria-hidden>
						*
					</span>
				</span>
				<input
					className={`${classes.input} ${classes.nameInput}`}
					type="text"
					value={draft.name}
					disabled={disabled}
					placeholder={t("pages.scenarioEdit.placeholders.name")}
					aria-invalid={nameMissing || undefined}
					onChange={(event) => {
						handleName(event.target.value);
					}}
				/>
				{nameMissing ? (
					<span className={classes.fieldError}>
						{t("pages.scenarioEdit.nameRequired")}
					</span>
				) : null}
			</label>
			<label className={classes.field}>
				<span className={classes.label}>
					{t("pages.scenarioEdit.description")}
				</span>
				<textarea
					className={`${classes.textarea} ${classes.fieldTextarea}`}
					rows={5}
					value={draft.description}
					disabled={disabled}
					placeholder={t("pages.scenarioEdit.placeholders.description")}
					onChange={(event) => {
						handleDescription(event.target.value);
					}}
				/>
			</label>
			<label className={classes.field}>
				<span className={classes.label}>
					{t("pages.scenarioEdit.systemPrompt")}
				</span>
				<textarea
					className={`${classes.textarea} ${classes.fieldTextarea}`}
					rows={5}
					value={draft.systemPrompt}
					disabled={disabled}
					placeholder={t("pages.scenarioEdit.placeholders.systemPrompt")}
					onChange={(event) => {
						handlePrompt(event.target.value);
					}}
				/>
			</label>
			<div className={classes.metaRow}>
				<div className={classes.field}>
					<span className={classes.label} id="scenario-category-label">
						{t("pages.scenarioEdit.category")}
						<span className={classes.requiredMark} aria-hidden>
							*
						</span>
					</span>
					<div className={classes.categoryRow}>
						<select
							className={classes.categorySelect}
							value={selectedCategory}
							disabled={disabled}
							aria-labelledby="scenario-category-label"
							aria-invalid={categoryMissing || undefined}
							onChange={(event) => {
								handleCategory(event.target.value);
							}}
						>
							<option value="">
								{t("pages.scenarioEdit.categoryPlaceholder")}
							</option>
							{options.map((name) => (
								<option key={name} value={name}>
									{name}
								</option>
							))}
						</select>
						<button
							type="button"
							className={classes.iconSquare}
							disabled={disabled}
							aria-expanded={categoryOpen}
							aria-label={t("pages.scenarioEdit.addCategory")}
							onClick={handleToggleCategory}
						>
							<Plus size={14} strokeWidth={1.65} aria-hidden />
						</button>
						<span title={removeTitle}>
							<button
								type="button"
								className={`${classes.iconSquare} ${classes.iconSquareDanger}`}
								disabled={disabled || !selectedCategory || categoryUsed}
								aria-label={t("pages.scenarioEdit.removeCategory")}
								onClick={handleRemoveCategory}
							>
								<Trash2 size={14} strokeWidth={1.65} aria-hidden />
							</button>
						</span>
					</div>
					{categoryOpen ? (
						<div className={classes.inlineAdd}>
							<input
								className={classes.categoryInput}
								type="text"
								value={categoryText}
								disabled={disabled}
								placeholder={t("pages.scenarioEdit.placeholders.category")}
								aria-label={t("pages.scenarioEdit.placeholders.category")}
								onChange={(event) => {
									setCategoryText(event.target.value);
								}}
								onKeyDown={(event) => {
									if (event.key === "Enter") {
										event.preventDefault();
										handleAddCategory();
									}
									if (event.key === "Escape") {
										event.preventDefault();
										handleCancelCategory();
									}
								}}
							/>
							<button
								type="button"
								className={classes.smallButton}
								disabled={disabled || !normalizeCategory(categoryText)}
								onClick={handleAddCategory}
							>
								{t("pages.scenarioEdit.addQuestion")}
							</button>
							<button
								type="button"
								className={classes.smallButton}
								disabled={disabled}
								onClick={handleCancelCategory}
							>
								{t("pages.scenarioEdit.cancel")}
							</button>
						</div>
					) : null}
					{categoryMissing ? (
						<span className={classes.fieldError}>
							{t("pages.scenarioEdit.categoryRequired")}
						</span>
					) : null}
				</div>
				<label className={classes.field}>
					<span className={classes.label}>
						{t("pages.scenarioEdit.context")}
					</span>
					<input
						className={`${classes.input} ${classes.contextInput}`}
						type="number"
						min={1}
						step={1}
						value={contextRaw}
						disabled={disabled}
						placeholder={t("pages.scenarioEdit.placeholders.context")}
						aria-invalid={(showRequired && contextInvalid) || undefined}
						onChange={(event) => {
							handleContext(event.target.value);
						}}
					/>
					{showRequired && contextInvalid ? (
						<span className={classes.fieldError}>
							{t("pages.scenarioEdit.contextInvalid")}
						</span>
					) : null}
				</label>
			</div>
			<section
				className={classes.editorQuestions}
				aria-label={t("pages.scenario.questions")}
			>
				{latest ? (
					<div className={classes.undo}>
						<p className={classes.undoText}>
							{t("pages.scenarioEdit.removed", {
								number: latest.index + 1,
								text:
									questionPreview(latest.text) ||
									t("pages.scenarioEdit.emptyQuestion"),
							})}
						</p>
						<button
							type="button"
							className={classes.undoButton}
							disabled={disabled}
							onClick={handleUndo}
						>
							{t("pages.scenarioEdit.undo")}
						</button>
					</div>
				) : null}
				<div className={classes.questionEditor}>
					<div className={classes.questionList}>
						<div className={classes.questionsHead}>
							<span className={classes.questionsLabel}>
								{t("pages.scenario.questions")}
							</span>
							<button
								type="button"
								className={classes.smallButton}
								disabled={disabled}
								onClick={handleAddQuestion}
							>
								{t("pages.scenarioEdit.addQuestion")}
							</button>
						</div>
						<div
							className={classes.questionMenu}
							role="listbox"
							aria-label={t("pages.scenario.questions")}
						>
							{draft.questions.length === 0 ? (
								<p className={classes.questionEmpty}>
									{t("pages.scenario.noQuestions")}
								</p>
							) : (
								draft.questions.map((question, index) => {
									const active = index === selected;
									const rowClass = active
										? `${classes.questionRow} ${classes.questionRowSelected}`
										: classes.questionRow;
									const pickClass = active
										? `${classes.questionPick} ${classes.questionPickSelected}`
										: classes.questionPick;
									return (
										<div
											key={questionKey(index, question)}
											className={rowClass}
											role="presentation"
										>
											<button
												type="button"
												className={pickClass}
												role="option"
												aria-selected={active}
												draggable={!disabled}
												onClick={() => {
													setSelected(index);
												}}
												onDragStart={(event) => {
													handleDragStart(index, event);
												}}
												onDragEnd={() => {
													setDragIndex(null);
												}}
												onDragOver={(event) => {
													event.preventDefault();
												}}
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
												disabled={disabled}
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
								})
							)}
						</div>
					</div>
					<div className={classes.questionColumn}>
						<textarea
							className={`${classes.textarea} ${classes.questionArea}`}
							aria-label={questionLabel}
							placeholder={t("pages.scenarioEdit.placeholders.question")}
							value={selectedText}
							disabled={disabled || selected < 0}
							onChange={(event) => {
								handleQuestion(event.target.value);
							}}
						/>
					</div>
				</div>
			</section>
		</div>
	);
};

const categoryOptions = (
	categories: ScenarioCategory[],
	extras: string[],
	hidden: string[],
	selected: string,
): string[] => {
	const names = new Set<string>();
	for (const category of categories) {
		names.add(category.name);
	}
	for (const extra of extras) {
		names.add(extra);
	}
	if (selected) {
		names.add(selected);
	}
	const hiddenSet = new Set(hidden);
	if (selected) {
		hiddenSet.delete(selected);
	}
	return [...names]
		.filter((name) => name && !hiddenSet.has(name))
		.sort((left, right) => left.localeCompare(right));
};

const questionKey = (index: number, text: string): string => {
	return `${index}:${text.slice(0, 24)}`;
};
