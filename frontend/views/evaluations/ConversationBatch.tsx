import { Typography } from "@mantine/core";
import { Markdown } from "@tanstack/markdown/react";
import type { TFunction } from "i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { itemCount } from "../../code/itemCount.ts";
import classes from "./conversation.module.css";
import {
	type BatchView,
	dropStatsLines,
	type ReplyJson,
	transcriptRoles,
} from "./conversationBatches.ts";

interface ConversationBatchProps {
	batch: BatchView;
	total: number;
	isOpen: (id: string) => boolean;
	onToggle: (id: string) => void;
}

export const ConversationBatch = ({
	batch,
	total,
	isOpen,
	onToggle,
}: ConversationBatchProps) => {
	const { t } = useTranslation();
	const meta = batchMeta(batch, t);

	return (
		<section
			id={`conversation-batch-${batch.number}`}
			className={classes.batch}
			data-conversation-batch={batch.number}
		>
			<div className={classes.batchHeader}>
				<h2 className={classes.batchTitle}>
					{t("pages.evaluations.conversationBatchTitle", {
						number: batch.number,
						total,
					})}
				</h2>
				{meta ? <p className={classes.batchMeta}>{meta}</p> : null}
			</div>
			<UserTurn batch={batch} isOpen={isOpen} onToggle={onToggle} />
			<ReplyTurn batch={batch} isOpen={isOpen} onToggle={onToggle} />
		</section>
	);
};

const batchMeta = (batch: BatchView, translate: TFunction): string => {
	const parts: string[] = [];
	if (batch.modelCount > 0) {
		parts.push(
			itemCount(
				batch.modelCount,
				"pages.evaluations.conversationModelOne",
				"pages.evaluations.conversationModels",
				translate,
			),
		);
	}
	if (batch.turnCount > 0) {
		parts.push(
			itemCount(
				batch.turnCount,
				"pages.evaluations.conversationTurnOne",
				"pages.evaluations.conversationTurns",
				translate,
			),
		);
	}
	if (batch.promptTokens !== null) {
		parts.push(
			translate("pages.evaluations.conversationPromptTokens", {
				count: batch.promptTokens.toLocaleString("en-US"),
			}),
		);
	}
	if (batch.completionTokens !== null) {
		parts.push(
			translate("pages.evaluations.conversationCompletionTokens", {
				count: batch.completionTokens.toLocaleString("en-US"),
			}),
		);
	}
	return parts.join(" · ");
};

const sectionId = (batchNumber: number, part: string): string => {
	return `batch-${batchNumber}-${part}`;
};

interface SectionControls {
	isOpen: (id: string) => boolean;
	onToggle: (id: string) => void;
}

const UserTurn = ({
	batch,
	isOpen,
	onToggle,
}: { batch: BatchView } & SectionControls) => {
	const { t } = useTranslation();
	const user = batch.user;
	const instructionsId = sectionId(batch.number, "instructions");
	const previousId = sectionId(batch.number, "previous");
	const transcriptsId = sectionId(batch.number, "transcripts");

	return (
		<article
			className={classes.turn}
			aria-label={t("pages.evaluations.conversationSent")}
		>
			<div className={classes.turnLabel}>
				{t("pages.evaluations.conversationSent")}
			</div>
			<div className={classes.subs}>
				<SubSection
					title={t("pages.evaluations.conversationInstructions")}
					id={instructionsId}
					open={isOpen(instructionsId)}
					onToggle={onToggle}
				>
					<Reading text={user.instructions} />
				</SubSection>
				<SubSection
					title={t("pages.evaluations.conversationPrevious")}
					id={previousId}
					open={isOpen(previousId)}
					onToggle={onToggle}
				>
					<PreviousScores
						batch={batch}
						modelsId={sectionId(batch.number, "previous-models")}
						isOpen={isOpen}
						onToggle={onToggle}
					/>
				</SubSection>
				<SubSection
					title={t("pages.evaluations.conversationTranscripts")}
					id={transcriptsId}
					open={isOpen(transcriptsId)}
					onToggle={onToggle}
				>
					<Transcripts batch={batch} isOpen={isOpen} onToggle={onToggle} />
				</SubSection>
			</div>
		</article>
	);
};

const PreviousScores = ({
	batch,
	modelsId,
	isOpen,
	onToggle,
}: { batch: BatchView; modelsId: string } & SectionControls) => {
	const { t } = useTranslation();
	const user = batch.user;
	if (user.previousJson) {
		return (
			<JsonReply
				json={user.previousJson}
				modelsId={modelsId}
				modelsOpen={isOpen(modelsId)}
				onToggle={onToggle}
			/>
		);
	}
	if (!user.previousEmpty && user.previousRaw) {
		return (
			<CopyBlock
				text={user.previousRaw}
				label={t("pages.evaluations.conversationCopy")}
				copiedLabel={t("pages.evaluations.conversationCopied")}
				kind="raw"
			/>
		);
	}
	return (
		<p className={classes.empty}>{t("pages.evaluations.conversationEmpty")}</p>
	);
};

const Transcripts = ({
	batch,
	isOpen,
	onToggle,
}: { batch: BatchView } & SectionControls) => {
	const user = batch.user;
	if (user.transcripts.length > 0) {
		return (
			<div className={classes.transcripts}>
				{user.transcripts.map((section) => {
					const id = sectionId(batch.number, `model-${section.key}`);
					return (
						<SubSection
							key={section.key}
							title={section.key}
							id={id}
							mono
							open={isOpen(id)}
							onToggle={onToggle}
						>
							<TranscriptBody text={section.text} />
						</SubSection>
					);
				})}
			</div>
		);
	}
	if (!user.rawTranscripts) {
		return null;
	}
	return <TranscriptBody text={user.rawTranscripts} />;
};

const TranscriptBody = ({ text }: { text: string }) => {
	const turns = transcriptRoles(text);
	if (!turns) {
		return <Reading text={dropStatsLines(text)} />;
	}
	return (
		<div className={classes.transcriptBody}>
			{turns.map((turn) => (
				<Fragment key={`${turn.role}-${turn.start}`}>
					<div className={classes.role}>{turn.role}</div>
					<div className={classes.turnText}>
						<Reading text={turn.text} />
					</div>
				</Fragment>
			))}
		</div>
	);
};

const ReplyTurn = ({
	batch,
	isOpen,
	onToggle,
}: { batch: BatchView } & SectionControls) => {
	const { t } = useTranslation();
	const title = batch.replyJson
		? t("pages.evaluations.conversationResponseJson")
		: t("pages.evaluations.conversationResponse");
	const id = sectionId(batch.number, "reply");
	const modelsId = sectionId(batch.number, "reply-models");

	return (
		<article
			className={classes.turn}
			aria-label={t("pages.evaluations.conversationReply")}
		>
			<div className={classes.turnLabel}>
				{t("pages.evaluations.conversationReply")}
			</div>
			<SubSection title={title} id={id} open={isOpen(id)} onToggle={onToggle}>
				{batch.replyJson ? (
					<JsonReply
						json={batch.replyJson}
						modelsId={modelsId}
						modelsOpen={isOpen(modelsId)}
						onToggle={onToggle}
					/>
				) : (
					<Reading text={batch.replyText} />
				)}
			</SubSection>
		</article>
	);
};

const JsonReply = ({
	json,
	modelsId,
	modelsOpen,
	onToggle,
}: {
	json: ReplyJson;
	modelsId: string;
	modelsOpen: boolean;
	onToggle: (id: string) => void;
}) => {
	const { t } = useTranslation();
	const rows = itemCount(
		json.scoreCount,
		"pages.evaluations.conversationScoreOne",
		"pages.evaluations.conversationScores",
		t,
	);

	const handleModels = (): void => {
		onToggle(modelsId);
	};

	return (
		<CopyBlock
			text={json.full}
			label={t("pages.evaluations.conversationCopy")}
			copiedLabel={t("pages.evaluations.conversationCopied")}
			kind="json"
		>
			{json.models ? (
				<>
					<pre className={classes.jsonPre}>{json.visible}</pre>
					<button
						type="button"
						className={classes.modelsToggle}
						aria-expanded={modelsOpen}
						aria-controls={modelsId}
						onClick={handleModels}
					>
						{t("pages.evaluations.conversationModelsToggle", { rows })}
					</button>
					{modelsOpen ? (
						<pre id={modelsId} className={classes.jsonPre}>
							{json.models}
						</pre>
					) : null}
					<pre className={classes.jsonPre}>{"}"}</pre>
				</>
			) : (
				<pre className={classes.jsonPre}>{json.full}</pre>
			)}
		</CopyBlock>
	);
};

const SubSection = ({
	title,
	id,
	open,
	onToggle,
	mono = false,
	children,
}: {
	title: string;
	id: string;
	open: boolean;
	onToggle: (id: string) => void;
	mono?: boolean;
	children: ReactNode;
}) => {
	const handleToggle = (): void => {
		onToggle(id);
	};

	const titleClass = mono ? classes.toggleMono : undefined;

	return (
		<div className={classes.sub}>
			<button
				type="button"
				className={classes.toggle}
				aria-expanded={open}
				aria-controls={id}
				onClick={handleToggle}
			>
				<span className={classes.toggleMain}>
					<span className={titleClass}>{title}</span>
					<Chevron open={open} />
				</span>
			</button>
			<div id={id} className={classes.subBody} hidden={!open}>
				{open ? children : null}
			</div>
		</div>
	);
};

const CopyBlock = ({
	text,
	label,
	copiedLabel,
	kind,
	children,
}: {
	text: string;
	label: string;
	copiedLabel: string;
	kind: "raw" | "json";
	children?: ReactNode;
}) => {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) {
			return;
		}
		const timer = window.setTimeout(() => {
			setCopied(false);
		}, 1400);
		return () => {
			window.clearTimeout(timer);
		};
	}, [copied]);

	const handleCopy = (): void => {
		if (!navigator.clipboard) {
			return;
		}
		void navigator.clipboard.writeText(text).then(() => {
			setCopied(true);
		});
	};

	const buttonClass = copied
		? `${classes.copy} ${classes.copied}`
		: classes.copy;

	return (
		<div className={classes.jsonWrap}>
			<button type="button" className={buttonClass} onClick={handleCopy}>
				{copied ? copiedLabel : label}
			</button>
			{kind === "raw" ? (
				<pre className={`${classes.raw} ${classes.rawCopy}`}>{text}</pre>
			) : (
				<div className={classes.jsonBox}>{children}</div>
			)}
		</div>
	);
};

const Reading = ({ text }: { text: string }) => {
	if (!text) {
		return null;
	}
	return (
		<Typography className={classes.reading}>
			<Markdown>{text}</Markdown>
		</Typography>
	);
};

const Chevron = ({ open }: { open: boolean }) => {
	if (open) {
		return (
			<ChevronDown
				className={classes.chevron}
				size={14}
				strokeWidth={1.65}
				aria-hidden
			/>
		);
	}
	return (
		<ChevronRight
			className={classes.chevron}
			size={14}
			strokeWidth={1.65}
			aria-hidden
		/>
	);
};
