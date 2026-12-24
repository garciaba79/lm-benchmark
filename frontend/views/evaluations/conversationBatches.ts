import type { EvaluationTurnView } from "shared/types";

/**
 * One stored user message and the reply that follows it.
 * The service already groups models into the batches it sent.
 * The current Settings batch size is not applied again.
 * The sentence between the instructions and the scores JSON has no
 * section of its own, so it stays at the end of the instructions.
 */

export interface TranscriptSection {
	key: string;
	text: string;
}

export interface TranscriptTurn {
	role: "User" | "Assistant";
	text: string;
	start: number;
}

export interface ReplyJson {
	full: string;
	visible: string;
	models: string;
	scoreCount: number;
}

export interface UserTurn {
	instructions: string;
	previousEmpty: boolean;
	previousJson: ReplyJson | null;
	previousRaw: string;
	previousKeys: string[];
	transcripts: TranscriptSection[];
	rawTranscripts: string;
}

export interface BatchView {
	number: number;
	modelCount: number;
	turnCount: number;
	promptTokens: number | null;
	completionTokens: number | null;
	user: UserTurn;
	replyText: string;
	replyJson: ReplyJson | null;
}

const currentMark = "\nCurrent results JSON:\n";
const transcriptMark = "\nNew transcripts:\n";
const instructionMark = "\n---\n";

export const conversationBatches = (
	messages: readonly EvaluationTurnView[],
): BatchView[] => {
	const pairs = pairTurns(messages);
	const batches: BatchView[] = [];
	for (let index = 0; index < pairs.length; index += 1) {
		const pair = pairs[index];
		if (!pair) {
			continue;
		}
		batches.push(toBatch(pair, index + 1));
	}
	return batches;
};

const pairTurns = (
	messages: readonly EvaluationTurnView[],
): { user: EvaluationTurnView | null; reply: EvaluationTurnView | null }[] => {
	const pairs: {
		user: EvaluationTurnView | null;
		reply: EvaluationTurnView | null;
	}[] = [];
	let index = 0;
	while (index < messages.length) {
		const current = messages[index];
		if (!current) {
			index += 1;
			continue;
		}
		if (current.role !== "user") {
			pairs.push({ user: null, reply: current });
			index += 1;
			continue;
		}
		const next = messages[index + 1];
		if (next && next.role !== "user") {
			pairs.push({ user: current, reply: next });
			index += 2;
			continue;
		}
		pairs.push({ user: current, reply: null });
		index += 1;
	}
	return pairs;
};

const toBatch = (
	pair: { user: EvaluationTurnView | null; reply: EvaluationTurnView | null },
	number: number,
): BatchView => {
	const parsedUser = pair.user ? userTurn(pair.user.content) : emptyUser();
	const reply = pair.reply ? replyTurn(pair.reply.content) : null;
	const user = withTranscripts(parsedUser, reply?.keys ?? []);
	const modelCount = countModels(user);
	const turnCount = (pair.user ? 1 : 0) + (pair.reply ? 1 : 0);
	return {
		number,
		modelCount,
		turnCount,
		promptTokens: null,
		completionTokens: null,
		user,
		replyText: reply?.text ?? "",
		replyJson: reply?.json ?? null,
	};
};

const withTranscripts = (
	user: UserTurn,
	replyKeys: readonly string[],
): UserTurn => {
	if (!user.rawTranscripts) {
		return user;
	}
	const seen = new Set(user.previousKeys);
	const fresh = replyKeys.filter((key) => key && !seen.has(key));
	const keys = fresh.length > 0 ? fresh : headingKeys(user.rawTranscripts);
	const transcripts = sectionsFromKeys(user.rawTranscripts, keys);
	return {
		...user,
		transcripts,
		rawTranscripts: transcripts.length > 0 ? "" : user.rawTranscripts,
	};
};

const countModels = (user: UserTurn): number => {
	if (user.transcripts.length > 0) {
		return user.transcripts.length;
	}
	if (user.rawTranscripts) {
		return headingKeys(user.rawTranscripts).length;
	}
	return 0;
};

const emptyUser = (): UserTurn => {
	return {
		instructions: "",
		previousEmpty: true,
		previousJson: null,
		previousRaw: "",
		previousKeys: [],
		transcripts: [],
		rawTranscripts: "",
	};
};

/**
 * Newer batches name the scores JSON and the transcript block.
 * Older batches put each model under a `### key` line and omit those marks.
 * Both become the same three sections. A message with neither stays instructions.
 */
const userTurn = (content: string): UserTurn => {
	const text = content.replace(/\r\n/g, "\n");
	const currentAt = text.indexOf(currentMark);
	const transcriptAt = text.indexOf(transcriptMark);
	if (currentAt < 0 || transcriptAt < currentAt) {
		return markedUser(text);
	}
	const before = text.slice(0, currentAt);
	const instructions = instructionText(before);
	const previous = readPrevious(
		text.slice(currentAt + currentMark.length, transcriptAt),
	);
	const rawTranscripts = text
		.slice(transcriptAt + transcriptMark.length)
		.trim();
	return {
		instructions,
		previousEmpty: previous.empty,
		previousJson: previous.json,
		previousRaw: previous.raw,
		previousKeys: previous.keys,
		transcripts: [],
		rawTranscripts,
	};
};

const markedUser = (text: string): UserTurn => {
	const transcripts = sectionsFromKeys(text, headingKeys(text));
	if (transcripts.length === 0) {
		return {
			...emptyUser(),
			instructions: text.trim(),
		};
	}
	const first = transcripts[0];
	const firstAt = first ? findHeading(text, first.key) : -1;
	const instructions = firstAt > 0 ? text.slice(0, firstAt).trim() : "";
	return {
		...emptyUser(),
		instructions,
		transcripts,
	};
};

const instructionText = (before: string): string => {
	const split = before.lastIndexOf(instructionMark);
	if (split < 0) {
		return before.trim();
	}
	const instructions = before.slice(0, split).trim();
	const prompt = before.slice(split + instructionMark.length).trim();
	if (!prompt) {
		return instructions;
	}
	if (!instructions) {
		return prompt;
	}
	return `${instructions}\n\n${prompt}`;
};

const readPrevious = (
	raw: string,
): {
	empty: boolean;
	json: ReplyJson | null;
	raw: string;
	keys: string[];
} => {
	const trimmed = raw.trim();
	if (!trimmed) {
		return { empty: true, json: null, raw: "", keys: [] };
	}
	try {
		const parsed: unknown = JSON.parse(trimmed);
		if (isEmptyScores(parsed)) {
			return { empty: true, json: null, raw: "", keys: [] };
		}
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
			return { empty: false, json: null, raw: trimmed, keys: [] };
		}
		return {
			empty: false,
			json: replyJson(parsed as Record<string, unknown>),
			raw: "",
			keys: modelKeys(parsed),
		};
	} catch {
		return { empty: false, json: null, raw: trimmed, keys: [] };
	}
};

const sectionsFromKeys = (
	text: string,
	keys: readonly string[],
): TranscriptSection[] => {
	const placed: { key: string; index: number }[] = [];
	const missing: string[] = [];
	const used = new Set<string>();
	for (const key of keys) {
		if (!key || used.has(key)) {
			continue;
		}
		used.add(key);
		const index = findHeading(text, key);
		if (index < 0) {
			missing.push(key);
			continue;
		}
		placed.push({ key, index });
	}
	if (placed.length === 0) {
		return [];
	}
	placed.sort((left, right) => left.index - right.index);
	const sections: TranscriptSection[] = [];
	for (let index = 0; index < placed.length; index += 1) {
		const current = placed[index];
		if (!current) {
			continue;
		}
		const bodyStart = current.index + `### ${current.key}`.length;
		const next = placed[index + 1];
		const bodyEnd = next ? next.index : text.length;
		sections.push({
			key: current.key,
			text: text.slice(bodyStart, bodyEnd).trim(),
		});
	}
	for (const key of missing) {
		sections.push({ key, text: "" });
	}
	return sections;
};

const findHeading = (text: string, key: string): number => {
	const needle = `### ${key}`;
	let from = 0;
	while (from <= text.length) {
		const found = text.indexOf(needle, from);
		if (found < 0) {
			return -1;
		}
		const lineStart = found === 0 || text[found - 1] === "\n";
		const after = found + needle.length;
		const lineEnd = after === text.length || text[after] === "\n";
		if (lineStart && lineEnd) {
			return found;
		}
		from = found + 1;
	}
	return -1;
};

const modelKeyPattern = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

/**
 * A model heading is `### key` where the key looks like a model id
 * and the export header or the user turn starts within the next lines.
 * A `### Strengths` line inside an answer is not a model.
 */
const headingKeys = (text: string): string[] => {
	const lines = text.split("\n");
	const keys: string[] = [];
	for (let index = 0; index < lines.length; index += 1) {
		const match = /^### (\S+)$/.exec(lines[index]?.trim() ?? "");
		const key = match?.[1];
		if (!key || !isModelKey(key) || !hasTranscriptStart(lines, index + 1)) {
			continue;
		}
		keys.push(key);
	}
	return keys;
};

const isModelKey = (key: string): boolean => {
	if (!modelKeyPattern.test(key)) {
		return false;
	}
	return /[0-9./_]/.test(key);
};

const hasTranscriptStart = (
	lines: readonly string[],
	start: number,
): boolean => {
	const end = Math.min(lines.length, start + 24);
	for (let index = start; index < end; index += 1) {
		const line = lines[index]?.trim() ?? "";
		if (line.startsWith("Model:") || line === userMark) {
			return true;
		}
	}
	return false;
};

const replyTurn = (
	content: string,
): { text: string; json: ReplyJson | null; keys: string[] } => {
	const text = content.trim();
	const parsed = parseObject(text);
	if (!parsed) {
		return { text, json: null, keys: [] };
	}
	return { text, json: replyJson(parsed), keys: modelKeys(parsed) };
};

const parseObject = (text: string): Record<string, unknown> | null => {
	if (!text.startsWith("{")) {
		return null;
	}
	try {
		const parsed: unknown = JSON.parse(text);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
			return null;
		}
		return parsed as Record<string, unknown>;
	} catch {
		return null;
	}
};

const replyJson = (record: Record<string, unknown>): ReplyJson => {
	const hasModels = Object.hasOwn(record, "models");
	const modelsValue = record.models;
	const rest: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(record)) {
		if (key === "models") {
			continue;
		}
		rest[key] = value;
	}
	let visible = withoutClose(JSON.stringify(rest, null, 2));
	if (hasModels && Object.keys(rest).length > 0) {
		visible = `${visible},`;
	}
	const models = hasModels ? modelsFragment(modelsValue) : "";
	return {
		full: JSON.stringify(record, null, 2),
		visible,
		models,
		scoreCount: Array.isArray(modelsValue) ? modelsValue.length : 0,
	};
};

const withoutClose = (printed: string): string => {
	const end = printed.lastIndexOf("}");
	if (end < 0) {
		return printed;
	}
	return printed.slice(0, end).trimEnd();
};

const modelsFragment = (models: unknown): string => {
	const printed = JSON.stringify({ models }, null, 2);
	const firstBreak = printed.indexOf("\n");
	const lastBreak = printed.lastIndexOf("\n}");
	if (firstBreak < 0 || lastBreak <= firstBreak) {
		return printed;
	}
	return printed.slice(firstBreak + 1, lastBreak);
};

const isEmptyScores = (value: unknown): boolean => {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return false;
	}
	const record = value as Record<string, unknown>;
	for (const [key, field] of Object.entries(record)) {
		if (key === "models") {
			if (Array.isArray(field) && field.length > 0) {
				return false;
			}
			continue;
		}
		if (Array.isArray(field)) {
			if (field.length > 0) {
				return false;
			}
			continue;
		}
		if (typeof field === "string") {
			if (field.trim()) {
				return false;
			}
			continue;
		}
		if (field !== null && field !== undefined) {
			return false;
		}
	}
	return true;
};

const modelKeys = (value: unknown): string[] => {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return [];
	}
	const models = (value as { models?: unknown }).models;
	if (!Array.isArray(models)) {
		return [];
	}
	const keys: string[] = [];
	for (const row of models) {
		if (!row || typeof row !== "object") {
			continue;
		}
		const record = row as { key?: unknown; model?: unknown };
		const key =
			typeof record.key === "string"
				? record.key
				: typeof record.model === "string"
					? record.model
					: "";
		if (key) {
			keys.push(key);
		}
	}
	return keys;
};

const userMark = "> #### 💬 User";
const assistantMark = "> #### 🤖 Assistant";

/**
 * The stored transcript is an LM Studio export. The conversation view shows
 * the user and assistant turns, the same way the mockup does.
 */
export const transcriptRoles = (text: string): TranscriptTurn[] | null => {
	const source = text.replace(/\r\n/g, "\n");
	const found = roleMarks(source);
	if (found.length === 0) {
		return null;
	}
	const turns: TranscriptTurn[] = [];
	for (let index = 0; index < found.length; index += 1) {
		const current = found[index];
		if (!current) {
			continue;
		}
		const start = current.index + current.mark.length;
		const next = found[index + 1];
		const end = next ? next.index : source.length;
		const slice = source.slice(start, end).trim();
		const text = current.role === "Assistant" ? dropStatsLines(slice) : slice;
		turns.push({
			role: current.role,
			text,
			start,
		});
	}
	return turns;
};

const roleMarks = (
	source: string,
): { role: TranscriptTurn["role"]; index: number; mark: string }[] => {
	const marks = [
		{ role: "User" as const, mark: userMark },
		{ role: "Assistant" as const, mark: assistantMark },
	];
	const found: { role: TranscriptTurn["role"]; index: number; mark: string }[] =
		[];
	for (const item of marks) {
		let from = 0;
		while (from <= source.length) {
			const index = source.indexOf(item.mark, from);
			if (index < 0) {
				break;
			}
			const lineStart = index === 0 || source[index - 1] === "\n";
			const after = index + item.mark.length;
			const lineEnd = after === source.length || source[after] === "\n";
			if (lineStart && lineEnd) {
				found.push({ role: item.role, index, mark: item.mark });
			}
			from = after;
		}
	}
	found.sort((left, right) => left.index - right.index);
	return found;
};

/**
 * The benchmark appends one stats footer to each assistant turn,
 * such as "141 t/s, 470 tokens, 3s, 5%". The conversation view leaves it out.
 */
const statsLine = /^\d+(?:\.\d+)? t\/s, \d+ tokens, \d+s(?:, \d+%)?$/;

export const dropStatsLines = (text: string): string => {
	const kept: string[] = [];
	for (const line of text.split("\n")) {
		if (statsLine.test(line.trim())) {
			continue;
		}
		kept.push(line);
	}
	return kept
		.join("\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
};
