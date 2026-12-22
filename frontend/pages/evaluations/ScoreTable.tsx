import { Markdown } from "@tanstack/markdown/react";
import type { TFunction } from "i18next";
import { ArrowUpRight, Search } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { EvaluationScoreView } from "shared/types";
import help from "../../components/HelpPopover.module.css";
import { HelpPopover } from "../../components/HelpPopover.tsx";
import { ListScroll } from "../../components/ListScroll.tsx";
import classes from "./evaluations.module.css";
import {
	formatScore,
	isPeak,
	type ScoreField,
	type ScorePeaks,
} from "./formatReport.ts";

interface ScoreHeadingProps {
	query: string;
	onQuery: (query: string) => void;
}

interface ScoreTableProps {
	scenarioId: string;
	rows: EvaluationScoreView[];
	peaks: ScorePeaks;
	selected: ReadonlySet<string>;
	onToggle: (key: string, additive: boolean) => void;
}

interface ScoreFooterProps {
	shown: number;
	total: number;
	modelLabel: string;
	requests: number | null;
	tokens: number | null;
}

const numericFields: {
	field: ScoreField;
	label: string;
	title: string;
	col: string;
}[] = [
	{
		field: "avgTps",
		label: "tps",
		title: "Average tokens per second",
		col: classes.colTps,
	},
	{
		field: "correctness",
		label: "corr",
		title: "Correctness",
		col: classes.colCorr,
	},
	{
		field: "quality",
		label: "qual",
		title: "Quality",
		col: classes.colQual,
	},
	{
		field: "taskUnderstanding",
		label: "under",
		title: "Task understanding",
		col: classes.colUnder,
	},
	{
		field: "instructionFollowing",
		label: "inst",
		title: "Instruction following",
		col: classes.colInst,
	},
	{
		field: "usefulness",
		label: "use",
		title: "Usefulness",
		col: classes.colUse,
	},
	{
		field: "faithfulness",
		label: "faith",
		title: "Faithfulness",
		col: classes.colFaith,
	},
];

export const ScoreFooter = ({
	shown,
	total,
	modelLabel,
	requests,
	tokens,
}: ScoreFooterProps) => {
	const { t } = useTranslation();
	return (
		<div className={classes.footer}>
			<span>{t("pages.evaluations.showing", { shown, total })}</span>
			<span>{footerText(modelLabel, requests, tokens, t)}</span>
		</div>
	);
};

export const ScoreHeading = ({ query, onQuery }: ScoreHeadingProps) => {
	const { t } = useTranslation();

	const handleQuery = (value: string): void => {
		onQuery(value);
	};

	return (
		<div className={classes.scoreHead}>
			<div className={classes.titleRow}>
				<h2 id="model-scores-title" className={classes.sectionTitle}>
					{t("pages.evaluations.modelScores")}
				</h2>
				<HelpPopover
					label={t("pages.evaluations.columnsLabel")}
					title={t("pages.evaluations.columnsTitle")}
					dialogLabel={t("pages.evaluations.columnsDialog")}
					variant="columns"
				>
					<ul className={help.list}>
						<HelpItem label="tps" text={t("pages.evaluations.help.tps")} />
						<HelpItem label="corr" text={t("pages.evaluations.help.corr")} />
						<HelpItem label="qual" text={t("pages.evaluations.help.qual")} />
						<HelpItem label="under" text={t("pages.evaluations.help.under")} />
						<HelpItem label="inst" text={t("pages.evaluations.help.inst")} />
						<HelpItem label="use" text={t("pages.evaluations.help.use")} />
						<HelpItem label="faith" text={t("pages.evaluations.help.faith")} />
						<HelpItem
							label="pros / cons / notes"
							text={t("pages.evaluations.help.notes")}
						/>
						<HelpItem
							label="Result"
							text={t("pages.evaluations.help.result")}
						/>
					</ul>
					<p className={help.caption}>{t("pages.evaluations.help.bands")}</p>
				</HelpPopover>
			</div>
			<label className={classes.search}>
				<span className={classes.searchIcon} aria-hidden>
					<Search size={14} strokeWidth={1.65} />
				</span>
				<input
					type="search"
					className={classes.searchInput}
					value={query}
					placeholder={t("pages.evaluations.search")}
					aria-label={t("pages.evaluations.searchLabel")}
					onChange={(event) => {
						handleQuery(event.target.value);
					}}
				/>
			</label>
		</div>
	);
};

export const ScoreTable = ({
	scenarioId,
	rows,
	peaks,
	selected,
	onToggle,
}: ScoreTableProps) => {
	return (
		<div className={classes.tableSlot}>
			<table className={classes.table}>
				<ScoreColumns />
				<ScoreHead />
			</table>
			<ListScroll className={classes.tableWrap}>
				<table className={classes.table}>
					<ScoreColumns />
					<tbody>
						{rows.map((row) => (
							<ScoreRow
								key={row.key}
								scenarioId={scenarioId}
								row={row}
								peaks={peaks}
								selected={selected.has(row.key)}
								onToggle={onToggle}
							/>
						))}
					</tbody>
				</table>
			</ListScroll>
		</div>
	);
};

const ScoreColumns = () => {
	return (
		<colgroup>
			<col className={classes.colModel} />
			{numericFields.map((column) => (
				<col key={column.field} className={column.col} />
			))}
			<col />
			<col className={classes.resultCell} />
		</colgroup>
	);
};

const ScoreHead = () => {
	const { t } = useTranslation();

	return (
		<thead>
			<tr>
				<th scope="col" className={classes.modelCell}>
					{t("pages.evaluations.columns.model")}
				</th>
				{numericFields.map((column) => (
					<th
						key={column.field}
						scope="col"
						className={classes.num}
						title={column.title}
					>
						{column.label}
					</th>
				))}
				<th scope="col">{t("pages.evaluations.columns.notes")}</th>
				<th scope="col" className={classes.resultCell}>
					{t("pages.evaluations.columns.result")}
				</th>
			</tr>
		</thead>
	);
};

interface ScoreRowProps {
	scenarioId: string;
	row: EvaluationScoreView;
	peaks: ScorePeaks;
	selected: boolean;
	onToggle: (key: string, additive: boolean) => void;
}

const ScoreRow = ({
	scenarioId,
	row,
	peaks,
	selected,
	onToggle,
}: ScoreRowProps) => {
	const { t } = useTranslation();
	const rowClass = selected
		? `${classes.row} ${classes.selected}`
		: classes.row;

	const handleClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		const target = event.target;
		if (!(target instanceof HTMLElement)) {
			return;
		}
		if (target.closest("a")) {
			return;
		}
		onToggle(row.key, event.metaKey || event.ctrlKey);
	};

	return (
		<tr className={rowClass} onClick={handleClick}>
			<td className={classes.modelCell}>
				<div className={classes.name}>{row.displayName}</div>
				{row.subtitle ? (
					<div className={classes.subtitle}>{row.subtitle}</div>
				) : null}
			</td>
			{numericFields.map((column) => {
				const value = row[column.field];
				const cellClass = isPeak(peaks, column.field, value)
					? `${classes.num} ${classes.peak}`
					: classes.num;
				return (
					<td key={column.field} className={cellClass}>
						{formatScore(value)}
					</td>
				);
			})}
			<td className={classes.assessment}>
				<NoteLine label={t("pages.evaluations.pros")} text={row.pros} />
				<NoteLine label={t("pages.evaluations.cons")} text={row.cons} />
				<NoteLine label={t("pages.evaluations.note")} text={row.notes} />
			</td>
			<td className={classes.resultCell}>
				<Link
					className={classes.iconButton}
					to={`/results/${encodeURIComponent(scenarioId)}/${encodeURIComponent(row.key)}`}
					aria-label={t("pages.evaluations.viewResult", {
						name: row.displayName,
					})}
					title={t("pages.evaluations.viewResultTitle")}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</Link>
			</td>
		</tr>
	);
};

const NoteLine = ({ label, text }: { label: string; text: string }) => {
	if (!text) {
		return null;
	}
	return (
		<p className={classes.noteLine}>
			<span className={classes.noteTag}>{label}: </span>
			<span className={classes.noteBody}>
				<Markdown>{text}</Markdown>
			</span>
		</p>
	);
};

const HelpItem = ({ label, text }: { label: string; text: string }) => {
	return (
		<li className={help.item}>
			<span className={help.key}>{label}</span>
			{" — "}
			{text}
		</li>
	);
};

const footerText = (
	model: string,
	requests: number | null,
	tokens: number | null,
	t: TFunction,
): string => {
	const modelText = t("pages.evaluations.footerModel", { model });
	if (tokens === null || requests === null) {
		return modelText;
	}
	const requestText =
		requests === 1
			? t("pages.evaluations.oneRequest")
			: t("pages.evaluations.manyRequests", { count: requests });
	return t("pages.evaluations.footerTokens", {
		model: modelText,
		tokens: tokens.toLocaleString("en-US"),
		requests: requestText,
	});
};
