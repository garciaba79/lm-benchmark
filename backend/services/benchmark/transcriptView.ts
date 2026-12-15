import { formatContext, formatDuration, pythonFixed0 } from "./format.js";
import { isRecord, type LooseRecord } from "./records.js";

export const resultsPlaceholder =
	"# Evaluation Results\n\nPaste the cloud model evaluation here.\n";

export function transcriptMarkdownFromRecord(record: LooseRecord): string {
	const messages = Array.isArray(record.messages) ? record.messages : [];
	const turns: { user: string; assistant: string; statsLine: string }[] = [];
	for (let index = 0; index < messages.length; index += 1) {
		const message = messages[index];
		if (!isRecord(message) || message.role !== "user") {
			continue;
		}
		const next = messages[index + 1];
		const assistant = isRecord(next) && next.role === "assistant" ? next : null;
		turns.push({
			user: typeof message.content === "string" ? message.content : "",
			assistant:
				assistant && typeof assistant.content === "string"
					? assistant.content
					: "",
			statsLine:
				assistant && typeof assistant.stats_line === "string"
					? assistant.stats_line
					: "",
		});
		if (assistant) {
			index += 1;
		}
	}
	return transcriptMarkdown(
		{ key: record.key, display_name: record.display_name ?? null },
		typeof record.created === "string" ? record.created : "",
		formatContext(record.context_length),
		turns,
		{ name: typeof record.test === "string" ? record.test : "" },
	);
}

export function transcriptMarkdown(
	model: LooseRecord,
	created: string,
	contextLabel: string,
	turns: readonly { user: string; assistant: string; statsLine: string }[],
	testInfo: LooseRecord,
): string {
	const name = textOr(model.display_name, textOr(model.key, ""));
	const lines = [
		`# ${name}`,
		`Model: ${textOr(model.key, "")}`,
		`Test: ${textOr(testInfo.name, "")}`,
		`Created: ${created}`,
		"Exported from: LM Studio (via test script)",
		`Context ${contextLabel}`,
		"",
	];
	for (const turn of turns) {
		lines.push("> #### 💬 User", "", turn.user, "");
		lines.push("> #### 🤖 Assistant", "", turn.assistant, "");
		if (turn.statsLine) {
			lines.push(turn.statsLine, "");
		}
	}
	return `${lines.join("\n").replace(/\s+$/, "")}\n`;
}

export function transcriptRecord(
	model: LooseRecord,
	scenarioId: string,
	testInfo: LooseRecord,
	created: string,
	contextLength: number | null,
	systemPrompt: string | null,
	turns: readonly { user: string; assistant: string; statsLine: string }[],
	snapshot?: {
		inference: LooseRecord;
		scenarioVersion: { scenario: string; created: string } | null;
		questions: readonly string[];
		scenarioSettings: LooseRecord;
	},
): LooseRecord {
	const messages: LooseRecord[] = [];
	for (const turn of turns) {
		messages.push({ role: "user", content: turn.user });
		const assistant: LooseRecord = {
			role: "assistant",
			content: turn.assistant,
		};
		if (turn.statsLine) {
			assistant.stats_line = turn.statsLine;
		}
		messages.push(assistant);
	}
	const record: LooseRecord = {
		key: textOr(model.key, ""),
		display_name: model.display_name ?? null,
		scenario: scenarioId,
		test: textOr(testInfo.name, ""),
		created,
		context_length: contextLength,
		system_prompt: systemPrompt,
		messages,
	};
	if (snapshot) {
		record.inference = snapshot.inference;
		record.scenario_version = snapshot.scenarioVersion;
		record.questions = [...snapshot.questions];
		record.scenario_settings = snapshot.scenarioSettings;
	}
	return record;
}

export function modelStatRecord(
	model: LooseRecord,
	modelKey: string,
	contextLabel: string,
	contextLength: number | null,
	avgTps: number,
	totalSeconds: number,
	questionTimes: number[],
	scenarioId: string,
	fileName: string,
): LooseRecord {
	return {
		key: modelKey,
		display_name: fieldOrNull(model, "display_name"),
		params: fieldOrNull(model, "params"),
		quant: fieldOrNull(model, "quant"),
		size_gb: fieldOrNull(model, "size_gb"),
		context: contextLabel,
		context_length: contextLength,
		avg_tps: avgTps,
		total_seconds: totalSeconds,
		question_times: questionTimes,
		scenario: scenarioId,
		file: fileName,
	};
}

export function testMarkdown(
	testInfo: LooseRecord,
	scenarioId: string,
	created: string,
	models: readonly LooseRecord[],
): string {
	const lines = [
		`# Test: ${textOr(testInfo.name, scenarioId)}`,
		"",
		`**Description:** ${textOr(testInfo.description, "")}`,
		"",
		`Scenario folder: ${scenarioId}  `,
		"",
		`Run time: ${created}  `,
		"",
		`Models recorded: ${models.length}  `,
		"",
		"## Models",
		"",
	];
	for (const model of models) {
		lines.push(modelLine(model));
	}
	return `${lines.join("\n").replace(/\s+$/, "")}\n`;
}

export function evaluationSection(content: string): string {
	const normalized = content.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
	const marker = "## Evaluation status";
	const index = normalized.indexOf(marker);
	if (index === -1) {
		return "";
	}
	return `${normalized.slice(index).trim()}\n`;
}

export function appendEvaluationSection(
	content: string,
	section: string,
): string {
	if (!section) {
		return content;
	}
	return `${content.replace(/\s+$/, "")}\n\n${section.trim()}\n`;
}

export function mergeStats(
	existing: unknown,
	modelStat: LooseRecord,
	scenarioId: string,
	created: string,
): LooseRecord {
	const source = isRecord(existing) ? existing : {};
	const models = upsertWithoutErrors(source.models, modelStat);
	const totalSeconds = models.reduce((sum, model) => {
		if ("error" in model) {
			return sum;
		}
		const seconds = model.total_seconds;
		return sum + (typeof seconds === "number" ? seconds : 0);
	}, 0);
	return {
		scenario: scenarioId,
		run_time: created,
		overall_seconds: totalSeconds,
		models,
	};
}

function upsertWithoutErrors(
	existing: unknown,
	modelStat: LooseRecord,
): LooseRecord[] {
	const key = modelStat.key;
	if ("error" in modelStat || typeof key !== "string" || !key) {
		return modelsOf(existing);
	}
	const updated: LooseRecord[] = [];
	let found = false;
	for (const model of modelsOf(existing)) {
		if (model.key === key) {
			updated.push(modelStat);
			found = true;
		} else {
			updated.push(model);
		}
	}
	if (!found) {
		updated.push(modelStat);
	}
	return updated;
}

function modelsOf(data: unknown): LooseRecord[] {
	if (!Array.isArray(data)) {
		return [];
	}
	const order: string[] = [];
	const byKey = new Map<string, LooseRecord>();
	for (const item of data) {
		if (!isRecord(item) || typeof item.key !== "string" || !item.key) {
			continue;
		}
		if (!byKey.has(item.key)) {
			order.push(item.key);
		}
		byKey.set(item.key, item);
	}
	return order.map((key) => byKey.get(key) as LooseRecord);
}

function modelLine(model: LooseRecord): string {
	if ("error" in model) {
		return `- ${textOr(model.key, "")} — ERROR: ${textOr(model.error, "")}`;
	}
	const title = textOr(model.display_name, "") || textOr(model.key, "");
	return (
		`- ${title} (${orQuestion(model.params)} / ${orQuestion(model.quant)} / ` +
		`${pythonScalar(model.size_gb)} GB) Context: ${pythonScalar(model.context)} ` +
		`→ \`${pythonScalar(model.file)}\``
	);
}

export function statsMarkdown(stats: LooseRecord): string {
	const models = modelsOf(stats.models).filter((model) => !("error" in model));
	if (models.length === 0) {
		return "# Stats\n\nNo models were run.\n";
	}
	const questionCount = models.reduce((count, model) => {
		const times = Array.isArray(model.question_times)
			? model.question_times.length
			: 0;
		return Math.max(count, times);
	}, 0);
	const headers = ["Model", "Avg t/s", "Total time"].concat(
		Array.from({ length: questionCount }, (_value, index) => `Q${index + 1}`),
	);
	const rows = models.map((model) => {
		const times = Array.isArray(model.question_times)
			? model.question_times
			: [];
		const cells = [
			textOr(model.display_name, "") || textOr(model.key, "") || "-",
			typeof model.avg_tps === "number" ? pythonFixed0(model.avg_tps) : "-",
			typeof model.total_seconds === "number"
				? formatDuration(model.total_seconds)
				: "-",
		];
		for (let index = 0; index < questionCount; index += 1) {
			const time = times[index];
			cells.push(typeof time === "number" ? formatDuration(time) : "-");
		}
		return cells;
	});
	return markdownTable(
		"# Stats",
		headers,
		rows,
		typeof stats.overall_seconds === "number" ? stats.overall_seconds : null,
	);
}

export function rootStatsMarkdown(
	models: readonly LooseRecord[],
	overallSeconds: number,
): string {
	const rows = models.filter((model) => !("error" in model));
	if (rows.length === 0) {
		return "# System Stats\n\nNo models were run.\n";
	}
	const headers = [
		"Model",
		"Avg t/s",
		"Total time",
		"Used RAM",
		"Peak RAM",
		"Scenarios",
	];
	const tableRows = rows.map((model) => [
		textOr(model.display_name, "") || textOr(model.key, "") || "-",
		typeof model.avg_tps === "number" ? pythonFixed0(model.avg_tps) : "-",
		typeof model.total_seconds === "number"
			? formatDuration(model.total_seconds)
			: "-",
		model.used_ram ? "yes" : "no",
		typeof model.peak_ram_gb === "number" ? `${model.peak_ram_gb} GB` : "-",
		String(Array.isArray(model.scenarios) ? model.scenarios.length : 0),
	]);
	return markdownTable("# System Stats", headers, tableRows, overallSeconds);
}

function markdownTable(
	title: string,
	headers: string[],
	rows: string[][],
	overallSeconds: number | null,
): string {
	const widths = headers.map((header) => header.length);
	for (const row of rows) {
		row.forEach((cell, index) => {
			widths[index] = Math.max(widths[index] ?? 0, cell.length);
		});
	}
	const pad = (cells: string[]) =>
		`| ${cells.map((cell, index) => cell.padEnd(widths[index] ?? 0)).join(" | ")} |`;
	const lines = [title, ""];
	if (overallSeconds !== null) {
		lines.push(`Overall time (all models): ${formatDuration(overallSeconds)}`);
		lines.push("");
	}
	lines.push(pad(headers));
	lines.push(`| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`);
	for (const row of rows) {
		lines.push(pad(row));
	}
	return `${lines.join("\n")}\n`;
}

function fieldOrNull(model: LooseRecord, key: string): unknown {
	return key in model ? model[key] : null;
}

function textOr(value: unknown, fallback: string): string {
	return typeof value === "string" ? value : fallback;
}

function orQuestion(value: unknown): string {
	if (!value) {
		return "?";
	}
	return String(value);
}

function pythonScalar(value: unknown): string {
	if (value === null || value === undefined) {
		return "None";
	}
	return String(value);
}
