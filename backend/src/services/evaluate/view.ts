import { sortModels } from "./scores.js";
import type { ChatMessage, ModelScore, ResultsDocument } from "./types.js";

export function resultsMarkdown(document: ResultsDocument): string {
	const lines = [
		"# Evaluation Results",
		"",
		"## Summary",
		"",
		document.summary,
		"",
	];
	const sections: [string, readonly string[]][] = [
		["Key takeaways", document.takeaways],
		["Practical notes", document.practical],
		["Additional notes", document.notes],
	];
	for (const [heading, items] of sections) {
		lines.push(`## ${heading}`, "");
		for (const item of items) {
			lines.push(`- ${item}`);
		}
		lines.push("");
	}
	lines.push("## Results", "");
	lines.push(
		"| Model | t/s | Correctness | Quality | Task understanding | Instruction following | Usefulness | Faithfulness | Pros | Cons | Notes |",
	);
	lines.push(
		"| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
	);
	for (const model of sortModels(document.models)) {
		lines.push(`| ${modelCells(model).join(" | ")} |`);
	}
	lines.push("");
	return lines.join("\n");
}

export function conversationMarkdown(messages: readonly ChatMessage[]): string {
	const lines = ["# Evaluation Conversation", ""];
	for (const message of messages) {
		lines.push(`## ${pythonCapitalize(message.role || "user")}`, "");
		lines.push(message.content.trim(), "");
	}
	return `${lines.join("\n").replace(/\s+$/, "")}\n`;
}

export function withEvaluationStatus(
	existing: string | null,
	evaluated: number,
	total: number,
	missing: readonly string[],
): string {
	const missingText = missing.length > 0 ? missing.join(", ") : "None";
	const status = [
		"",
		"## Evaluation status",
		"",
		"#### Model results evaluated",
		"",
		`${evaluated} / ${total} models`,
		"",
		"#### Models missing",
		"",
		missingText,
		"",
	].join("\n");
	if (existing === null) {
		return `# Test\n\n(No test run recorded yet)\n${status}`;
	}
	const marker = "## Evaluation status";
	const head = existing.includes(marker)
		? (existing.split(marker)[0] ?? "")
		: existing;
	return `${head.replace(/\s+$/, "")}\n${status}`;
}

function modelCells(model: ModelScore): string[] {
	return [
		mdCell(model.key),
		mdCell(model.avg_tps),
		mdCell(model.correctness),
		mdCell(model.quality),
		mdCell(model.task_understanding),
		mdCell(model.instruction_following),
		mdCell(model.usefulness),
		mdCell(model.faithfulness),
		mdCell(model.pros),
		mdCell(model.cons),
		mdCell(model.notes),
	];
}

function mdCell(value: unknown): string {
	if (value === null || value === undefined) {
		return "—";
	}
	const text = String(value)
		.replaceAll("\r", " ")
		.replaceAll("\n", " ")
		.replaceAll("|", "\\|")
		.trim();
	return text || "—";
}

function pythonCapitalize(value: string): string {
	if (!value) {
		return "";
	}
	return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}
