import { type ScenarioRecord, ScenarioStatus } from "./types.js";

const fields = [
	"scenario",
	"name",
	"description",
	"ready",
	"status",
	"mode",
	"lastRun",
] as const;

export function scenariosJson(records: readonly ScenarioRecord[]): string {
	if (records.length === 0) {
		return "[]";
	}
	const lines = ["["];
	records.forEach((record, index) => {
		const comma = index === records.length - 1 ? "" : ",";
		lines.push("  {");
		fields.forEach((field, fieldIndex) => {
			const fieldComma = fieldIndex === fields.length - 1 ? "" : ",";
			lines.push(
				`    ${JSON.stringify(jsonName(field))}: ${fieldValue(record, field)}${fieldComma}`,
			);
		});
		lines.push(`  }${comma}`);
	});
	lines.push("]");
	return lines.join("\n");
}

export function scenariosMarkdown(records: readonly ScenarioRecord[]): string {
	const complete = records.filter(
		(record) => record.status === ScenarioStatus.Complete,
	);
	const partial = records.filter(
		(record) => record.status === ScenarioStatus.Partial,
	);
	const none = records.filter(
		(record) => record.status === ScenarioStatus.None,
	);
	const lines = [
		"# Scenarios",
		"",
		"## Summary",
		"",
		`${complete.length} complete, ${partial.length} partial, ${none.length} not started.`,
		"",
		"## Scenarios",
		"",
		`There are ${records.length} scenarios.`,
		"",
	];
	for (const record of records) {
		lines.push(`- ${record.scenario} (${record.status})`);
	}
	appendSection(lines, none, "## Uncompleted Scenarios");
	appendSection(lines, partial, "## Partially Completed Scenarios");
	appendSection(lines, complete, "## Completed Scenarios");
	lines.push(
		"",
		"## Suggestions",
		"",
		"Set modes in scenarios.json and run the tests to complete remaining scenarios.",
	);
	return `${lines.join("\n")}\n`;
}

function appendSection(
	lines: string[],
	records: readonly ScenarioRecord[],
	heading: string,
): void {
	if (records.length === 0) {
		return;
	}
	lines.push("", heading, "");
	for (const record of records) {
		lines.push(`- ${record.scenario}`);
	}
}

function jsonName(field: (typeof fields)[number]): string {
	return field === "lastRun" ? "last_run" : field;
}

function fieldValue(
	record: ScenarioRecord,
	field: (typeof fields)[number],
): string {
	const value = record[field];
	if (typeof value === "boolean") {
		return value ? "true" : "false";
	}
	if (value === null) {
		return "null";
	}
	return pythonString(value);
}

function pythonString(value: string): string {
	return JSON.stringify(value).replace(/[\u007f-\uffff]/g, (char) => {
		return `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
	});
}
