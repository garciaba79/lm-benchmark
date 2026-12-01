/**
 * File patterns found under scenarios/, results/, and archive/.
 *
 * Transcripts are <model>.json when that file is complete, otherwise
 * <model>.md. The markdown header carries Model, Test, Created, and Context.
 * Turns are marked "> #### 💬 User" and "> #### 🤖 Assistant".
 *
 * Judge files are evaluation-<model>.json, with evaluation-<model>.md as
 * the view. Older runs stored only the conversation markdown. A file named
 * grok.md or grok.json is that same conversation without the evaluation- prefix.
 * An older hand transcript uses bare "You" and "Grok" lines instead of headings.
 * Some score tables continue after the divider without a leading pipe, or use tabs.
 * evaluation.json is the index: model, file, and updated (Unix seconds).
 * The score table is results.json. results.md is used only when that JSON
 * is missing and the page contains a model table.
 */

import { isRecord } from "../../db/documents.js";

const userMarker = "> #### 💬 User";
const assistantMarker = "> #### 🤖 Assistant";
const statsLine = /^\d+(?:\.\d+)? t\/s\b/;
const sideJson = new Set([
	"models.json",
	"stats.json",
	"results.json",
	"evaluation.json",
	"info.json",
	"test.json",
	"inference.json",
	"scenarios.json",
]);
const sideMd = new Set([
	"stats.md",
	"results.md",
	"test.md",
	"info.md",
	"scenarios.md",
	"system.md",
]);

const scoreColumns: Record<string, string> = {
	model: "key",
	key: "key",
	"t/s": "avg_tps",
	"avg t/s": "avg_tps",
	avg_tps: "avg_tps",
	helpfulness: "usefulness",
	correctness: "correctness",
	quality: "quality",
	"output quality": "quality",
	"task understanding": "task_understanding",
	"instruction following": "instruction_following",
	usefulness: "usefulness",
	faithfulness: "faithfulness",
	pros: "pros",
	cons: "cons",
	notes: "notes",
};

export type ScoreRow = {
	key: string;
	avg_tps: number | null;
	correctness: number | null;
	quality: number | null;
	task_understanding: number | null;
	instruction_following: number | null;
	usefulness: number | null;
	faithfulness: number | null;
	pros: string;
	cons: string;
	notes: string;
};

export function scenarioParts(scenarioId: string): {
	category: string | null;
	scenarioName: string;
} {
	const parts = scenarioId.split("/").filter(Boolean);
	const scenarioName = parts[parts.length - 1] ?? scenarioId;
	const category = parts.length >= 2 ? (parts[parts.length - 2] ?? null) : null;
	return { category, scenarioName };
}

export function isTranscriptJson(name: string): boolean {
	return (
		name.endsWith(".json") &&
		!sideJson.has(name) &&
		!name.startsWith("evaluation-") &&
		name !== "grok.json"
	);
}

export function isTranscriptMarkdown(name: string): boolean {
	return (
		name.endsWith(".md") &&
		!sideMd.has(name) &&
		!name.startsWith("evaluation-") &&
		name !== "grok.md" &&
		!/^question\d+\.md$/.test(name)
	);
}

export function isEvaluationJson(name: string): boolean {
	return (
		(name.startsWith("evaluation-") && name.endsWith(".json")) ||
		name === "grok.json"
	);
}

export function isEvaluationMarkdown(name: string): boolean {
	return (
		(name.startsWith("evaluation-") && name.endsWith(".md")) ||
		name === "grok.md"
	);
}

export function judgeModelFromName(name: string): string {
	if (name === "grok.json" || name === "grok.md") {
		return "grok";
	}
	return name
		.replace(/^evaluation-/, "")
		.replace(/\.json$/, "")
		.replace(/\.md$/, "");
}

export function transcriptRecord(
	json: unknown,
	markdown: string | null,
): { record: Record<string, unknown> | null; missing: string[] } {
	const missing: string[] = [];
	const fromJson = isRecord(json) ? json : null;
	const fromMarkdown = markdown ? transcriptFromMarkdown(markdown) : null;
	const jsonComplete = completeTranscript(fromJson);
	if (markdown && !fromMarkdown && !jsonComplete) {
		missing.push("markdown transcript has no question turns");
	}
	const base = jsonComplete ? { ...fromJson } : overlay(fromMarkdown, fromJson);
	if (!jsonComplete && fromJson && !fromMarkdown) {
		missing.push("transcript JSON is incomplete and markdown is missing");
	}
	const record = isRecord(base) ? base : null;
	if (!record || typeof record.key !== "string" || !record.key) {
		missing.push("transcript key");
		return { record: null, missing };
	}
	if (!Array.isArray(record.messages) || record.messages.length === 0) {
		missing.push("transcript messages");
		return { record: null, missing };
	}
	if (typeof record.display_name !== "string" || !record.display_name) {
		missing.push("display_name");
	}
	if (typeof record.created !== "string" || !record.created) {
		missing.push("created");
	}
	return { record, missing };
}

export function conversationFromMarkdown(
	text: string,
): { role: string; content: string }[] {
	const headed = turnsFromHeadings(normalize(text));
	if (headed.length > 0) {
		return headed;
	}
	return turnsFromSpeakers(normalize(text));
}

export function scoresFromMarkdown(text: string): {
	rows: ScoreRow[];
	summary: string;
} | null {
	const tables = scoredTables(normalize(text));
	let best: string[][] | null = null;
	let bestScore = 0;
	for (const table of tables) {
		const score = scoreWidth(table);
		if (score > bestScore) {
			best = table;
			bestScore = score;
		}
	}
	if (!best || bestScore === 0) {
		return null;
	}
	const header = best[0]?.map((cell) => cell.trim().toLowerCase()) ?? [];
	const rows: ScoreRow[] = [];
	for (const line of best.slice(1)) {
		const row = emptyScore();
		header.forEach((label, index) => {
			const field = scoreColumns[label];
			const cell = (line[index] ?? "").trim();
			if (!field || !cell) {
				return;
			}
			assignScore(row, field, cell);
		});
		if (row.key) {
			rows.push(row);
		}
	}
	if (rows.length === 0) {
		return null;
	}
	const summary = summaryBeforeTable(normalize(text));
	return { rows, summary };
}

export function scoreTableKeys(text: string): string[] {
	const keys: string[] = [];
	const seen = new Set<string>();
	for (const table of scoredTables(normalize(text))) {
		const names =
			table[0]?.map((cell) => scoreColumns[cell.trim().toLowerCase()]) ?? [];
		const keyIndex = names.indexOf("key");
		if (keyIndex === -1) {
			continue;
		}
		for (const line of table.slice(1)) {
			const cell = (line[keyIndex] ?? "").trim();
			if (!cell || seen.has(cell)) {
				continue;
			}
			seen.add(cell);
			keys.push(cell);
		}
	}
	return keys;
}

export function helperText(markdown: string): string {
	return normalize(markdown)
		.replace(/^#\s+Info\s*\n+/i, "")
		.trim();
}

export function contextLengthFromLabel(label: string): number | null {
	const text = label.replace(/^Context:?\s+/i, "").trim();
	if (!text || text.toLowerCase() === "unknown") {
		return null;
	}
	const kilo = /^(\d+)\s*K$/i.exec(text);
	if (kilo) {
		return Number(kilo[1]) * 1024;
	}
	const number = Number(text.replaceAll(",", ""));
	return Number.isFinite(number) && number > 0 ? Math.trunc(number) : null;
}

function overlay(
	base: Record<string, unknown> | null,
	extra: Record<string, unknown> | null,
): Record<string, unknown> | null {
	if (!base && !extra) {
		return null;
	}
	const copy: Record<string, unknown> = { ...(base ?? {}) };
	if (!extra) {
		return copy;
	}
	for (const [key, value] of Object.entries(extra)) {
		if (value === null || value === undefined || value === "") {
			continue;
		}
		if (key === "messages" && (!Array.isArray(value) || value.length === 0)) {
			continue;
		}
		copy[key] = value;
	}
	return copy;
}

function completeTranscript(
	value: Record<string, unknown> | null,
): value is Record<string, unknown> {
	return (
		!!value &&
		typeof value.key === "string" &&
		!!value.key &&
		Array.isArray(value.messages) &&
		value.messages.length > 0
	);
}

function transcriptFromMarkdown(text: string): Record<string, unknown> | null {
	const normalized = normalize(text);
	const start = normalized.indexOf(userMarker);
	if (start === -1) {
		return null;
	}
	const header = normalized.slice(0, start);
	const record: Record<string, unknown> = {};
	for (const line of header.split("\n")) {
		if (line.startsWith("# ")) {
			record.display_name = line.slice(2).trim();
		} else if (line.startsWith("Model:")) {
			record.key = line.slice("Model:".length).trim();
		} else if (line.startsWith("Test:")) {
			record.test = line.slice("Test:".length).trim();
		} else if (line.startsWith("Created:")) {
			record.created = line.slice("Created:".length).trim();
		} else if (line.startsWith("Context")) {
			record.context_length = contextLengthFromLabel(line);
		}
	}
	const messages: Record<string, unknown>[] = [];
	const chunks = normalized.slice(start).split(userMarker);
	for (const chunk of chunks) {
		if (!chunk.trim()) {
			continue;
		}
		const splitAt = chunk.indexOf(assistantMarker);
		if (splitAt === -1) {
			messages.push({ role: "user", content: chunk.trim() });
			continue;
		}
		const user = chunk.slice(0, splitAt).trim();
		const assistant = assistantTurn(
			chunk.slice(splitAt + assistantMarker.length),
		);
		messages.push({ role: "user", content: user });
		messages.push(assistant);
	}
	if (messages.length === 0) {
		return null;
	}
	record.messages = messages;
	return record;
}

function assistantTurn(section: string): Record<string, unknown> {
	const lines = section.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
	let end = lines.length;
	while (end > 0 && !lines[end - 1]?.trim()) {
		end -= 1;
	}
	const last = end > 0 ? (lines[end - 1] ?? "") : "";
	const assistant: Record<string, unknown> = { role: "assistant" };
	if (statsLine.test(last.trim())) {
		assistant.stats_line = last.trim();
		end -= 1;
	}
	assistant.content = lines.slice(0, end).join("\n").trim();
	return assistant;
}

function scoredTables(text: string): string[][][] {
	const tables: string[][][] = [];
	for (const table of [...pipeTables(text), ...tsvTables(text)]) {
		if (scoreWidth(table) > 0) {
			tables.push(table);
		}
	}
	return tables;
}

function scoreWidth(table: string[][]): number {
	const header = table[0];
	if (!header) {
		return 0;
	}
	const names = header.map((cell) => scoreColumns[cell.trim().toLowerCase()]);
	if (!names.includes("key")) {
		return 0;
	}
	return names.filter((name) => name && name !== "key").length;
}

function turnsFromHeadings(text: string): { role: string; content: string }[] {
	return collectTurns(text, (line) => {
		const match = /^## (User|Assistant|Model)\s*$/i.exec(line);
		if (!match) {
			return null;
		}
		const heading = (match[1] ?? "").toLowerCase();
		return heading === "model" ? "assistant" : heading;
	});
}

function turnsFromSpeakers(text: string): { role: string; content: string }[] {
	return collectTurns(text, (line) => {
		if (line === "You") {
			return "user";
		}
		if (line === "Grok") {
			return "assistant";
		}
		return null;
	});
}

function collectTurns(
	text: string,
	roleOf: (line: string) => string | null,
): { role: string; content: string }[] {
	const messages: { role: string; content: string }[] = [];
	let role: string | null = null;
	let body: string[] = [];
	const flush = (): void => {
		if (!role) {
			body = [];
			return;
		}
		const content = body.join("\n").trim();
		body = [];
		if (content) {
			messages.push({ role, content });
		}
	};
	for (const line of text.split("\n")) {
		const next = roleOf(line.trim());
		if (next) {
			flush();
			role = next;
			continue;
		}
		if (role) {
			body.push(line);
		}
	}
	flush();
	return messages;
}

function pipeTables(text: string): string[][][] {
	const tables: string[][][] = [];
	let current: string[][] = [];
	let open = false;
	const close = (): void => {
		if (current.length > 1) {
			tables.push(current);
		}
		current = [];
		open = false;
	};
	for (const line of text.split("\n")) {
		const trimmed = line.trim();
		if (!trimmed) {
			close();
			continue;
		}
		const continues =
			trimmed.startsWith("|") || (open && trimmed.includes("|"));
		if (!continues) {
			close();
			continue;
		}
		open = true;
		if (isSeparator(trimmed)) {
			continue;
		}
		const row = trimmed.startsWith("|") ? trimmed : `|${trimmed}`;
		current.push(splitRow(row));
	}
	close();
	return tables;
}

function tsvTables(text: string): string[][][] {
	const tables: string[][][] = [];
	let current: string[][] = [];
	const close = (): void => {
		if (current.length > 1) {
			tables.push(current);
		}
		current = [];
	};
	for (const line of text.split("\n")) {
		if (!line.includes("\t")) {
			close();
			continue;
		}
		current.push(line.split("\t").map((cell) => cell.trim()));
	}
	close();
	return tables;
}

function isSeparator(line: string): boolean {
	return line.includes("-") && /^[\s|:-]+$/.test(line);
}

function splitRow(line: string): string[] {
	const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
	return trimmed.split("|").map((cell) => cell.trim());
}

function summaryBeforeTable(text: string): string {
	const index = text.indexOf("\n|");
	const head = index === -1 ? text : text.slice(0, index);
	return head
		.replace(/^#\s+Evaluation Results\s*/i, "")
		.replace(/^##\s+Summary\s*/i, "")
		.trim();
}

function emptyScore(): ScoreRow {
	return {
		key: "",
		avg_tps: null,
		correctness: null,
		quality: null,
		task_understanding: null,
		instruction_following: null,
		usefulness: null,
		faithfulness: null,
		pros: "",
		cons: "",
		notes: "",
	};
}

function assignScore(row: ScoreRow, field: string, cell: string): void {
	if (field === "key") {
		row.key = cell;
		return;
	}
	if (field === "pros" || field === "cons" || field === "notes") {
		row[field] = cell;
		return;
	}
	if (
		field === "avg_tps" ||
		field === "correctness" ||
		field === "quality" ||
		field === "task_understanding" ||
		field === "instruction_following" ||
		field === "usefulness" ||
		field === "faithfulness"
	) {
		const number = Number(cell.replaceAll(",", ""));
		row[field] = Number.isFinite(number) ? number : null;
	}
}

function normalize(text: string): string {
	return text.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
}
