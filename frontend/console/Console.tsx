import { ChevronDown, ChevronRight, ChevronUp, X } from "lucide-react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import {
	type Notification,
	relativeTime,
	unseenCount,
} from "../lib/notifications.ts";
import classes from "./Console.module.css";
import {
	clockTime,
	copyText,
	isFoldable,
	splitTail,
	visibleMessages,
} from "./format.ts";
import { clampConsoleHeight } from "./height.ts";
import { JsonText, MarkdownText } from "./markdown.tsx";
import type {
	ConsoleFilter,
	ConsoleLabels,
	ConsoleMessage,
	ConsoleOptions,
	ConsoleSection,
	ConsoleStatus,
} from "./types.ts";

type ConsoleChannel = "log" | "notifications";

const emptyNotifications: Notification[] = [];

type Props = {
	messages: ConsoleMessage[];
	status: ConsoleStatus;
	options: ConsoleOptions;
	labels: ConsoleLabels;
	open: boolean;
	filter: ConsoleFilter;
	onOpenChange: (open: boolean) => void;
	onFilterChange: (filter: ConsoleFilter) => void;
	onClear: (section: ConsoleSection) => void;
	onClearAll: () => void;
	onLoadBody?: (id: string) => void;
	notifications?: Notification[];
	unseenCount?: number;
	headerNotification?: Notification | null;
	onMarkSeen?: (ids?: string[]) => void;
	onRemoveNotification?: (id: string) => void;
	onClearNotifications?: () => void;
	heightMinPx?: number;
	heightMaxPx?: number;
	onHeightChange?: (heightPx: number) => void;
	onHeightCommit?: (heightPx: number) => void;
	onHeightReset?: () => void;
	onHeightCancel?: () => void;
};

export const Console = ({
	messages,
	status,
	options,
	labels,
	open,
	filter,
	onOpenChange,
	onFilterChange,
	onClear,
	onClearAll,
	onLoadBody,
	notifications,
	unseenCount: unseenCountProp,
	headerNotification,
	onMarkSeen,
	onRemoveNotification,
	onClearNotifications,
	heightMinPx,
	heightMaxPx,
	onHeightChange,
	onHeightCommit,
	onHeightReset,
	onHeightCancel,
}: Props) => {
	const logRef = useRef<HTMLDivElement>(null);
	const dragRef = useRef<{ startY: number; startHeight: number } | null>(null);
	const [pinned, setPinned] = useState(true);
	const [copied, setCopied] = useState(false);
	const [showEarlier, setShowEarlier] = useState(false);
	const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
	const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
	const [channel, setChannel] = useState<ConsoleChannel>("log");
	const showNotes = notifications !== undefined;
	const activeChannel: ConsoleChannel = showNotes ? channel : "log";
	const notes = notifications ?? emptyNotifications;
	const unseen = showNotes ? (unseenCountProp ?? unseenCount(notes)) : 0;
	const shown = visibleMessages(messages, options, filter);
	const viewingNotes = open && activeChannel === "notifications";
	const fallbackNote = notes.length > 0 ? notes[0] : null;
	const chosenNote =
		headerNotification !== undefined ? headerNotification : fallbackNote;
	const headerNote = showNotes && !viewingNotes ? chosenNote : null;
	const headerUnseen = showNotes && !viewingNotes ? unseen : 0;
	const headerNoteId = headerNote?.id ?? "";
	const [now, setNow] = useState(() => Date.now());
	const headerTime = headerNote ? relativeTime(headerNote.created, now) : "";
	const { earlier, recent } = splitTail(shown, options.keepLast);
	const rows = showEarlier ? shown : recent;
	const newestId = shown[shown.length - 1]?.id;
	const clearSection = filter === "both" ? null : filter;

	useEffect(() => {
		if (!headerNoteId) {
			return;
		}
		const timer = window.setInterval(() => {
			setNow(Date.now());
		}, 30_000);
		return () => {
			window.clearInterval(timer);
		};
	}, [headerNoteId]);

	useEffect(() => {
		if (!open || activeChannel !== "notifications" || !onMarkSeen) {
			return;
		}
		const ids = notes.filter((item) => !item.seen).map((item) => item.id);
		if (ids.length === 0) {
			return;
		}
		onMarkSeen(ids);
	}, [open, activeChannel, notes, onMarkSeen]);

	const rowCount = rows.length;
	useEffect(() => {
		if (!open || !options.autoScroll || !pinned) {
			return;
		}
		const node = logRef.current;
		if (node && rowCount >= 0) {
			node.scrollTop = node.scrollHeight;
		}
	}, [open, options.autoScroll, pinned, rowCount]);

	const handleScroll = (): void => {
		const node = logRef.current;
		if (!node) {
			return;
		}
		const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
		setPinned(distance < 24);
	};

	const handleCopy = (): void => {
		const expanded = new Set<string>();
		for (const message of shown) {
			if (
				isRowOpen(
					message,
					message.id === newestId,
					options.maxLength,
					opened,
					closed,
				)
			) {
				expanded.add(message.id);
			}
		}
		const text = copyText(
			shown,
			expanded,
			options.showTimestamps,
			options.showStacks,
		);
		if (navigator.clipboard) {
			void navigator.clipboard.writeText(text).catch(() => undefined);
		}
		setCopied(true);
		window.setTimeout(() => {
			setCopied(false);
		}, 1200);
	};

	const jump = (): void => {
		setPinned(true);
		const node = logRef.current;
		if (node) {
			node.scrollTop = node.scrollHeight;
		}
	};

	const canResize = open && onHeightCommit !== undefined;
	const minHeight = heightMinPx ?? options.heightPx;
	const maxHeight = heightMaxPx ?? options.heightPx;

	const heightFromDrag = (clientY: number): number | null => {
		const drag = dragRef.current;
		if (!drag) {
			return null;
		}
		const next = drag.startHeight + (drag.startY - clientY);
		return clampConsoleHeight(next, minHeight, maxHeight);
	};

	const handleResizeStart = (event: PointerEvent<HTMLButtonElement>): void => {
		if (!canResize) {
			return;
		}
		event.preventDefault();
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			// Capture can fail when the pointer is already gone.
		}
		dragRef.current = {
			startY: event.clientY,
			startHeight: options.heightPx,
		};
	};

	const handleResizeMove = (event: PointerEvent<HTMLButtonElement>): void => {
		const next = heightFromDrag(event.clientY);
		if (next === null) {
			return;
		}
		onHeightChange?.(next);
	};

	const handleResizeEnd = (event: PointerEvent<HTMLButtonElement>): void => {
		const drag = dragRef.current;
		const next = heightFromDrag(event.clientY);
		dragRef.current = null;
		if (next === null || drag === null) {
			return;
		}
		if (next === drag.startHeight) {
			onHeightCancel?.();
			return;
		}
		onHeightCommit?.(next);
	};

	const handleResizeCancel = (): void => {
		if (dragRef.current === null) {
			return;
		}
		dragRef.current = null;
		onHeightCancel?.();
	};

	const handleResizeReset = (): void => {
		if (!canResize) {
			return;
		}
		dragRef.current = null;
		onHeightReset?.();
	};

	const toggleRow = (message: ConsoleMessage, isOpen: boolean): void => {
		if (isOpen) {
			setClosed((current) => addId(current, message.id));
			setOpened((current) => removeId(current, message.id));
			return;
		}
		setOpened((current) => addId(current, message.id));
		setClosed((current) => removeId(current, message.id));
		if (message.bodyOmitted && !message.body) {
			onLoadBody?.(message.id);
		}
	};

	return (
		<footer className={classes.root} data-theme={options.theme}>
			{canResize ? (
				<button
					type="button"
					className={classes.resize}
					aria-label={labels.resize}
					title={labels.resetHeight}
					onPointerDown={handleResizeStart}
					onPointerMove={handleResizeMove}
					onPointerUp={handleResizeEnd}
					onPointerCancel={handleResizeCancel}
					onDoubleClick={handleResizeReset}
				/>
			) : null}
			<div className={classes.header}>
				{canResize ? (
					<span className={classes.grip} aria-hidden>
						<span className={classes.gripDot} />
						<span className={classes.gripDot} />
						<span className={classes.gripDot} />
					</span>
				) : null}
				<button
					type="button"
					className={classes.toggle}
					aria-expanded={open}
					aria-controls="console-log"
					aria-label={
						headerUnseen > 0
							? `${open ? labels.collapse : labels.expand}. ${labels.unseen(headerUnseen)}`
							: open
								? labels.collapse
								: labels.expand
					}
					onClick={() => {
						onOpenChange(!open);
					}}
				>
					<ChevronUp
						size={14}
						strokeWidth={1.65}
						aria-hidden
						className={open ? classes.chevronOpen : classes.chevron}
					/>
					<span>{labels.label}</span>
					{headerUnseen > 0 ? (
						<span className={classes.badge}>{headerUnseen}</span>
					) : null}
				</button>
				{headerNote ? (
					<p className={classes.summaryNote}>
						<span className={classes.summaryNoteTitle}>{headerNote.title}</span>
						{headerNote.source ? (
							<span className={classes.summaryNoteSource}>
								{headerNote.source}
							</span>
						) : null}
						{headerTime ? (
							<span className={classes.summaryNoteTime}>{headerTime}</span>
						) : null}
					</p>
				) : (
					<p className={classes.summary} />
				)}
				<div className={classes.status}>
					{status.detail ? (
						<span className={classes.detail}>{status.detail}</span>
					) : null}
					<span>{status.word}</span>
					<span className={dotClass(status.tone)} aria-hidden />
				</div>
			</div>
			{open ? (
				<>
					<div className={classes.toolbar}>
						{showNotes ? (
							<div
								className={classes.channels}
								role="tablist"
								aria-label={labels.channel}
							>
								<button
									type="button"
									role="tab"
									aria-selected={activeChannel === "log"}
									className={
										activeChannel === "log"
											? `${classes.channel} ${classes.channelActive}`
											: classes.channel
									}
									onClick={() => {
										setChannel("log");
									}}
								>
									{labels.log}
								</button>
								<button
									type="button"
									role="tab"
									aria-selected={activeChannel === "notifications"}
									className={
										activeChannel === "notifications"
											? `${classes.channel} ${classes.channelActive}`
											: classes.channel
									}
									onClick={() => {
										setChannel("notifications");
									}}
								>
									{labels.notifications}
								</button>
							</div>
						) : null}
						{activeChannel === "log" ? (
							<>
								<button
									type="button"
									className={classes.tool}
									onClick={handleCopy}
								>
									{copied ? labels.copied : labels.copy}
								</button>
								<button
									type="button"
									className={classes.tool}
									disabled={clearSection === null}
									title={
										clearSection === null ? labels.clearNeedsSection : undefined
									}
									onClick={() => {
										if (clearSection) {
											onClear(clearSection);
										}
									}}
								>
									{labels.clear}
								</button>
								<button
									type="button"
									className={classes.tool}
									onClick={onClearAll}
								>
									{labels.clearAll}
								</button>
								<div
									className={classes.filters}
									role="radiogroup"
									aria-label={labels.filter}
								>
									{(["info", "errors", "both"] as const).map((value) => (
										<label
											key={value}
											className={
												filter === value
													? `${classes.filter} ${classes.filterActive}`
													: classes.filter
											}
										>
											<input
												className={classes.filterInput}
												type="radio"
												name="console-filter"
												value={value}
												checked={filter === value}
												onChange={() => {
													onFilterChange(value);
												}}
											/>
											{labels[value]}
										</label>
									))}
								</div>
							</>
						) : (
							<button
								type="button"
								className={classes.tool}
								onClick={onClearNotifications}
							>
								{labels.clearNotifications}
							</button>
						)}
					</div>
					{activeChannel === "notifications" ? (
						<div
							className={classes.notes}
							style={{ height: options.heightPx, fontSize: options.fontSize }}
						>
							{notes.length === 0 ? (
								<p className={classes.empty}>{labels.emptyNotifications}</p>
							) : (
								<ul className={classes.noteList}>
									{notes.map((item) => (
										<NotificationRow
											key={item.id}
											item={item}
											labels={labels}
											onRemove={onRemoveNotification}
										/>
									))}
								</ul>
							)}
						</div>
					) : (
						<>
							<div
								id="console-log"
								ref={logRef}
								className={
									options.showTimestamps
										? classes.log
										: `${classes.log} ${classes.logNoTime}`
								}
								style={{ height: options.heightPx, fontSize: options.fontSize }}
								role="log"
								onScroll={handleScroll}
							>
								{earlier.length > 0 ? (
									<button
										type="button"
										className={classes.earlier}
										aria-expanded={showEarlier}
										onClick={() => {
											setShowEarlier((current) => !current);
										}}
									>
										<span className={classes.mark}>
											{showEarlier ? (
												<ChevronDown size={12} strokeWidth={1.65} aria-hidden />
											) : (
												<ChevronRight
													size={12}
													strokeWidth={1.65}
													aria-hidden
												/>
											)}
										</span>
										<span className={classes.earlierText}>
											{labels.earlier(earlier.length)}
										</span>
									</button>
								) : null}
								{rows.length === 0 ? (
									<p className={classes.empty}>{labels.empty}</p>
								) : (
									rows.map((message) => {
										const isOpen = isRowOpen(
											message,
											message.id === newestId,
											options.maxLength,
											opened,
											closed,
										);
										return (
											<ConsoleRow
												key={message.id}
												message={message}
												isOpen={isOpen}
												options={options}
												labels={labels}
												onToggle={() => {
													toggleRow(message, isOpen);
												}}
											/>
										);
									})
								)}
							</div>
							{activeChannel === "log" && !pinned ? (
								<button type="button" className={classes.jump} onClick={jump}>
									{labels.jumpToLatest}
								</button>
							) : null}
						</>
					)}
				</>
			) : null}
		</footer>
	);
};

const NotificationRow = ({
	item,
	labels,
	onRemove,
}: {
	item: Notification;
	labels: ConsoleLabels;
	onRemove?: (id: string) => void;
}) => {
	const time = relativeTime(item.created);
	return (
		<li className={classes.note}>
			<div className={classes.noteMain}>
				<span className={noteDotClass(item.level)} aria-hidden />
				<div className={classes.noteCopy}>
					<div className={classes.noteTitleRow}>
						<span className={classes.noteTitle}>{item.title}</span>
						{item.source ? (
							<span className={classes.noteSource}>{item.source}</span>
						) : null}
						{time ? <span className={classes.noteTime}>{time}</span> : null}
					</div>
					{item.body ? <p className={classes.noteBody}>{item.body}</p> : null}
				</div>
			</div>
			{item.notDeletable ? null : (
				<button
					type="button"
					className={classes.noteDelete}
					aria-label={labels.deleteNotification(item.title)}
					onClick={() => {
						onRemove?.(item.id);
					}}
				>
					<X size={14} strokeWidth={1.65} aria-hidden />
				</button>
			)}
		</li>
	);
};

const noteDotClass = (level: Notification["level"]): string => {
	if (level === "warn") {
		return `${classes.noteDot} ${classes.noteDotWarn}`;
	}
	if (level === "error") {
		return `${classes.noteDot} ${classes.noteDotError}`;
	}
	if (level === "running") {
		return `${classes.noteDot} ${classes.noteDotRunning}`;
	}
	return classes.noteDot;
};

const ConsoleRow = ({
	message,
	isOpen,
	options,
	labels,
	onToggle,
}: {
	message: ConsoleMessage;
	isOpen: boolean;
	options: ConsoleOptions;
	labels: ConsoleLabels;
	onToggle: () => void;
}) => {
	const foldable = isFoldable(message, options.maxLength);
	const time = options.showTimestamps ? clockTime(message.timestamp) : "";
	return (
		<div className={classes.row} data-level={message.level}>
			<span className={classes.mark}>
				{foldable ? (
					<button
						type="button"
						className={classes.markButton}
						aria-expanded={isOpen}
						aria-label={isOpen ? labels.collapseBlock : labels.expandBlock}
						onClick={onToggle}
					>
						{isOpen ? (
							<ChevronDown size={12} strokeWidth={1.65} aria-hidden />
						) : (
							<ChevronRight size={12} strokeWidth={1.65} aria-hidden />
						)}
					</button>
				) : (
					<span className={classes.markDot} aria-hidden />
				)}
			</span>
			{options.showTimestamps ? (
				<span className={classes.time}>{time}</span>
			) : null}
			<span className={levelClass(message.level)}>{message.level}</span>
			<span className={classes.line}>{message.text}</span>
			{foldable && isOpen ? (
				<div className={classes.block}>
					{message.body ? <MessageBody message={message} /> : null}
					{options.showStacks && message.stack ? (
						<pre className={classes.stack}>{message.stack}</pre>
					) : null}
				</div>
			) : null}
		</div>
	);
};

const MessageBody = ({ message }: { message: ConsoleMessage }) => {
	const body = message.body ?? "";
	if (message.kind === "json") {
		return <JsonText source={body} />;
	}
	if (message.kind === "markdown" || message.kind === "think") {
		return <MarkdownText source={body} />;
	}
	return <pre className={classes.plain}>{body}</pre>;
};

const isRowOpen = (
	message: ConsoleMessage,
	newest: boolean,
	maxLength: number,
	opened: ReadonlySet<string>,
	closed: ReadonlySet<string>,
): boolean => {
	if (!isFoldable(message, maxLength)) {
		return false;
	}
	if (opened.has(message.id)) {
		return true;
	}
	if (closed.has(message.id)) {
		return false;
	}
	if (message.kind === "think" || message.stack) {
		return false;
	}
	return newest;
};

const addId = (
	current: ReadonlySet<string>,
	id: string,
): ReadonlySet<string> => {
	const next = new Set(current);
	next.add(id);
	return next;
};

const removeId = (
	current: ReadonlySet<string>,
	id: string,
): ReadonlySet<string> => {
	const next = new Set(current);
	next.delete(id);
	return next;
};

const dotClass = (tone: ConsoleStatus["tone"]): string => {
	if (tone === "busy") {
		return `${classes.dot} ${classes.dotBusy}`;
	}
	if (tone === "warn") {
		return `${classes.dot} ${classes.dotWarn}`;
	}
	if (tone === "error") {
		return `${classes.dot} ${classes.dotError}`;
	}
	return `${classes.dot} ${classes.dotReady}`;
};

const levelClass = (level: ConsoleMessage["level"]): string => {
	if (level === "error") {
		return `${classes.level} ${classes.levelError}`;
	}
	if (level === "warn") {
		return `${classes.level} ${classes.levelWarn}`;
	}
	if (level === "debug") {
		return `${classes.level} ${classes.levelDebug}`;
	}
	if (level === "running") {
		return `${classes.level} ${classes.levelRunning}`;
	}
	return classes.level;
};
