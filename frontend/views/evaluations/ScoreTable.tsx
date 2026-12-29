import { Markdown } from "@tanstack/markdown/react";
import type { TFunction } from "i18next";
import { ArrowUpRight, Search } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { EvaluationScoreView } from "shared/types";
import { resultPath } from "../../code/resultPaths.ts";
import help from "../../components/HelpPopover.module.css";
import { HelpPopover } from "../../components/HelpPopover.tsx";
import {
	List,
	type ListColumn,
	ListIconLink,
	listMarks,
} from "../../components/list/index.ts";
import classes from "./evaluations.module.css";
import {
	formatScore,
	isPeak,
	isScoreSortColumn,
	type ScoreField,
	type ScorePeaks,
	type ScoreSortColumn,
	type ScoreSortDirection,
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
	sortColumn: ScoreSortColumn | null;
	sortDirection: ScoreSortDirection;
	onSort: (column: ScoreSortColumn) => void;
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
	width: number;
}[] = [
	{
		field: "avgTps",
		label: "tps",
		title: "Average tokens per second",
		width: 72,
	},
	{ field: "correctness", label: "corr", title: "Correctness", width: 64 },
	{ field: "quality", label: "qual", title: "Quality", width: 64 },
	{
		field: "taskUnderstanding",
		label: "under",
		title: "Task understanding",
		width: 72,
	},
	{
		field: "instructionFollowing",
		label: "inst",
		title: "Instruction following",
		width: 64,
	},
	{ field: "usefulness", label: "use", title: "Usefulness", width: 64 },
	{
		field: "faithfulness",
		label: "faith",
		title: "Faithfulness",
		width: 68,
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
	sortColumn,
	sortDirection,
	onSort,
	onToggle,
}: ScoreTableProps) => {
	const { t } = useTranslation();
	const columns = useMemo(() => {
		return scoreColumns(t, scenarioId, peaks);
	}, [t, scenarioId, peaks]);

	const handleSort = (columnId: string): void => {
		if (!isScoreSortColumn(columnId)) {
			return;
		}
		onSort(columnId);
	};

	return (
		<div className={classes.tableSlot}>
			<List
				className={classes.scoreList}
				rows={rows}
				columns={columns}
				rowId={(row) => row.key}
				title={t("pages.evaluations.modelScores")}
				selection="multiple"
				selectedIds={selected}
				sortColumn={sortColumn}
				sortDirection={sortDirection}
				onSort={handleSort}
				onSelect={(event) => {
					onToggle(event.row.key, event.additive);
				}}
				rowLabel={(row) => row.displayName}
			/>
		</div>
	);
};

const scoreColumns = (
	t: TFunction,
	scenarioId: string,
	peaks: ScorePeaks,
): ListColumn<EvaluationScoreView>[] => {
	const columns: ListColumn<EvaluationScoreView>[] = [
		{
			id: "model",
			title: t("pages.evaluations.columns.model"),
			width: 280,
			align: "left",
			verticalAlign: "top",
			render: (row) => (
				<>
					<div className={listMarks.name}>{row.displayName}</div>
					{row.subtitle ? (
						<div className={listMarks.detail}>{row.subtitle}</div>
					) : null}
				</>
			),
		},
	];
	for (const column of numericFields) {
		columns.push({
			id: column.field,
			title: column.label,
			hint: column.title,
			width: column.width,
			align: "right",
			render: (row) => {
				const value = row[column.field];
				const mark = isPeak(peaks, column.field, value)
					? `${listMarks.numeric} ${classes.peak}`
					: listMarks.numeric;
				return <span className={mark}>{formatScore(value)}</span>;
			},
		});
	}
	columns.push({
		id: "notes",
		title: t("pages.evaluations.columns.notes"),
		align: "left",
		verticalAlign: "top",
		render: (row) => (
			<div className={classes.assessment}>
				<NoteLine label={t("pages.evaluations.pros")} text={row.pros} />
				<NoteLine label={t("pages.evaluations.cons")} text={row.cons} />
				<NoteLine label={t("pages.evaluations.note")} text={row.notes} />
			</div>
		),
	});
	columns.push({
		id: "result",
		title: t("pages.evaluations.columns.result"),
		width: 72,
		sortable: false,
		render: (row) => {
			if (!scenarioId || !row.id) {
				return null;
			}
			return (
				<ListIconLink
					to={resultPath(scenarioId, row.id)}
					label={t("pages.evaluations.viewResult", { name: row.displayName })}
					title={t("pages.evaluations.viewResultTitle")}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</ListIconLink>
			);
		},
	});
	return columns;
};

const NoteLine = ({ label, text }: { label: string; text: string }) => {
	if (!text) {
		return null;
	}
	return (
		<div className={classes.noteLine}>
			<span className={classes.noteTag}>{label}: </span>
			<span className={classes.noteBody}>
				<Markdown>{text}</Markdown>
			</span>
		</div>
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
