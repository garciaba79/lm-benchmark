import { RotateCcw } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	type InferenceField,
	type InferenceValue,
	inferenceGroups,
} from "shared/types";
import { saveInferenceOverride } from "../../code/inferenceApi.ts";
import {
	draftChanged,
	draftFrom,
	type FieldDraft,
	fieldLabel,
	formatFieldValue,
	isOverridden,
	parseField,
	payloadFrom,
} from "./fields.ts";
import classes from "./inference.module.css";

interface InferenceFormProps {
	scenario: string;
	model: string;
	fields: readonly InferenceField[];
	stored: Record<string, InferenceValue>;
	locked: boolean;
	onSaved: () => void;
	onFailed: () => void;
}

const groupText: Record<(typeof inferenceGroups)[number], string> = {
	sampling: "pages.inference.samplingText",
	penalties: "pages.inference.penaltiesText",
	generation: "pages.inference.generationText",
	load: "pages.inference.loadText",
};

const groupTitle: Record<(typeof inferenceGroups)[number], string> = {
	sampling: "pages.inference.sampling",
	penalties: "pages.inference.penalties",
	generation: "pages.inference.generation",
	load: "pages.inference.load",
};

export const InferenceForm = ({
	scenario,
	model,
	fields,
	stored,
	locked,
	onSaved,
	onFailed,
}: InferenceFormProps) => {
	const { t } = useTranslation();
	const [draft, setDraft] = useState<FieldDraft>(() =>
		draftFrom(fields, stored),
	);
	const [text, setText] = useState<Record<string, string>>({});
	const draftRef = useRef(draft);
	const storedRef = useRef(stored);
	const chain = useRef(Promise.resolve());
	draftRef.current = draft;
	storedRef.current = stored;

	const persist = (next: FieldDraft): void => {
		if (!draftChanged(fields, next, storedRef.current)) {
			return;
		}
		const payload = payloadFrom(fields, next);
		chain.current = chain.current
			.then(async () => {
				await saveInferenceOverride({
					scenario,
					key: model,
					values: payload.values,
					defaults: payload.defaults,
				});
				onSaved();
			})
			.catch(() => {
				onFailed();
			});
	};

	const commit = (
		field: InferenceField,
		value: InferenceValue | null,
	): void => {
		const next = { ...draftRef.current, [field.key]: value };
		draftRef.current = next;
		setDraft(next);
		persist(next);
	};

	const handleText = (
		field: InferenceField,
		event: ChangeEvent<HTMLInputElement>,
	): void => {
		const raw = event.target.value;
		setText((current) => ({ ...current, [field.key]: raw }));
	};

	const handleBlur = (field: InferenceField): void => {
		const raw = text[field.key];
		setText((current) => {
			if (!(field.key in current)) {
				return current;
			}
			const next = { ...current };
			delete next[field.key];
			return next;
		});
		if (raw === undefined) {
			return;
		}
		const parsed = parseField(field, raw);
		if (parsed === "invalid") {
			return;
		}
		commit(field, parsed);
	};

	const handleCheck = (
		field: InferenceField,
		event: ChangeEvent<HTMLInputElement>,
	): void => {
		commit(field, event.target.checked);
	};

	const handleSelect = (
		field: InferenceField,
		event: ChangeEvent<HTMLSelectElement>,
	): void => {
		const raw = event.target.value;
		if (field.choices && !field.choices.includes(raw)) {
			return;
		}
		commit(field, raw);
	};

	const handleReset = (field: InferenceField): void => {
		setText((current) => {
			if (!(field.key in current)) {
				return current;
			}
			const next = { ...current };
			delete next[field.key];
			return next;
		});
		commit(field, field.baseline);
	};

	const handleCommit = (field: InferenceField, raw: string): void => {
		setText((current) => {
			if (!(field.key in current)) {
				return current;
			}
			const next = { ...current };
			delete next[field.key];
			return next;
		});
		const parsed = parseField(field, raw);
		if (parsed === "invalid") {
			return;
		}
		commit(field, parsed);
	};

	const onLabel = t("pages.inference.on");
	const offLabel = t("pages.inference.off");

	return (
		<div>
			{inferenceGroups.map((group) => {
				const visible = fields.filter((field) => field.group === group);
				if (visible.length === 0) {
					return null;
				}
				return (
					<section key={group} className={classes.section}>
						<h2 className={classes.sectionTitle}>{t(groupTitle[group])}</h2>
						<p className={classes.sectionText}>{t(groupText[group])}</p>
						<div className={classes.grid}>
							{visible.map((field) => (
								<FieldControl
									key={field.key}
									field={field}
									value={draft[field.key] ?? null}
									typed={text[field.key]}
									locked={locked}
									onLabel={onLabel}
									offLabel={offLabel}
									onText={handleText}
									onBlur={handleBlur}
									onCheck={handleCheck}
									onSelect={handleSelect}
									onReset={handleReset}
									onCommit={handleCommit}
								/>
							))}
						</div>
					</section>
				);
			})}
		</div>
	);
};

const rangeValue = (
	field: InferenceField,
	value: InferenceValue | null,
	typed: string | undefined,
): number => {
	const min = field.min ?? 1;
	const max = field.max ?? min;
	const typedNumber =
		typed === undefined || typed.trim() === "" ? null : Number(typed);
	let current = min;
	if (typedNumber !== null && Number.isFinite(typedNumber)) {
		current = typedNumber;
	} else if (typeof value === "number") {
		current = value;
	}
	return Math.min(max, Math.max(min, current));
};

const commitRange = (
	field: InferenceField,
	raw: string,
	start: string | null,
	onCommit: (field: InferenceField, raw: string) => void,
): void => {
	if (start === null || start === raw) {
		return;
	}
	onCommit(field, raw);
};

interface FieldControlProps {
	field: InferenceField;
	value: InferenceValue | null;
	typed: string | undefined;
	locked: boolean;
	onLabel: string;
	offLabel: string;
	onText: (field: InferenceField, event: ChangeEvent<HTMLInputElement>) => void;
	onBlur: (field: InferenceField) => void;
	onCheck: (
		field: InferenceField,
		event: ChangeEvent<HTMLInputElement>,
	) => void;
	onSelect: (
		field: InferenceField,
		event: ChangeEvent<HTMLSelectElement>,
	) => void;
	onReset: (field: InferenceField) => void;
	onCommit: (field: InferenceField, raw: string) => void;
}

const FieldControl = ({
	field,
	value,
	typed,
	locked,
	onLabel,
	offLabel,
	onText,
	onBlur,
	onCheck,
	onSelect,
	onReset,
	onCommit,
}: FieldControlProps) => {
	const { t } = useTranslation();
	const label = fieldLabel(field.key);
	const overridden = isOverridden(field, value);
	const inputClass = overridden
		? `${classes.input} ${classes.inputOver}`
		: classes.input;
	const context = field.key === "context_length";
	const numberClass =
		context && field.max !== null
			? `${inputClass} ${classes.inputShort}`
			: inputClass;
	const studioShown =
		field.baseline === null
			? t("pages.inference.studioDefault")
			: formatFieldValue(field.baseline, onLabel, offLabel);
	const caption = t("pages.inference.studioValue", { value: studioShown });
	const fieldClass = context
		? `${classes.field} ${classes.fieldWide}`
		: classes.field;
	const sliderValue = rangeValue(field, value, typed);
	const rangeStart = useRef<string | null>(null);

	return (
		<div className={fieldClass}>
			<div className={classes.labelRow}>
				<label className={classes.label} htmlFor={`field-${field.key}`}>
					{label}
				</label>
				<span className={classes.caption}>{caption}</span>
			</div>
			{context && field.max !== null ? (
				<p className={classes.support}>
					{t("pages.inference.supports", { max: field.max })}
				</p>
			) : null}
			<div className={classes.control}>
				{context && field.max !== null ? (
					<input
						className={classes.range}
						type="range"
						min={field.min ?? 1}
						max={field.max}
						step={field.step ?? 1}
						value={sliderValue}
						disabled={locked}
						aria-label={label}
						onPointerDown={(event) => {
							rangeStart.current = event.currentTarget.value;
						}}
						onKeyDown={(event) => {
							rangeStart.current = event.currentTarget.value;
						}}
						onChange={(event) => {
							onText(field, event);
						}}
						onPointerUp={(event) => {
							commitRange(
								field,
								event.currentTarget.value,
								rangeStart.current,
								onCommit,
							);
						}}
						onKeyUp={(event) => {
							commitRange(
								field,
								event.currentTarget.value,
								rangeStart.current,
								onCommit,
							);
						}}
					/>
				) : null}
				{field.control === "boolean" ? (
					<label className={classes.check}>
						<input
							id={`field-${field.key}`}
							type="checkbox"
							checked={value === true}
							disabled={locked}
							onChange={(event) => {
								onCheck(field, event);
							}}
						/>
						<span>{value === true ? onLabel : offLabel}</span>
					</label>
				) : null}
				{field.control === "select" ? (
					<select
						id={`field-${field.key}`}
						className={
							overridden
								? `${classes.select} ${classes.selectOver}`
								: classes.select
						}
						value={typeof value === "string" ? value : ""}
						disabled={locked}
						onChange={(event) => {
							onSelect(field, event);
						}}
					>
						{(field.choices ?? []).map((choice) => (
							<option key={choice} value={choice}>
								{choice}
							</option>
						))}
					</select>
				) : null}
				{field.control === "number" ||
				field.control === "integer" ||
				field.control === "text" ? (
					<input
						id={`field-${field.key}`}
						className={numberClass}
						type={field.control === "text" ? "text" : "number"}
						inputMode={field.control === "text" ? "text" : "decimal"}
						step={field.step ?? undefined}
						min={field.min ?? undefined}
						max={field.max ?? undefined}
						value={typed ?? (value === null ? "" : String(value))}
						disabled={locked}
						onChange={(event) => {
							onText(field, event);
						}}
						onBlur={() => {
							onBlur(field);
						}}
					/>
				) : null}
				{overridden ? (
					<button
						type="button"
						className={classes.reset}
						disabled={locked}
						aria-label={t("pages.inference.reset", { name: label })}
						onClick={() => {
							onReset(field);
						}}
					>
						<RotateCcw size={14} strokeWidth={1.65} aria-hidden />
					</button>
				) : null}
			</div>
		</div>
	);
};
