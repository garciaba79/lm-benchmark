import type { ActiveModel } from "./types.js";

const fields = [
	"key",
	"display_name",
	"params",
	"quant",
	"bits_per_weight",
	"size_gb",
	"architecture",
	"format",
	"max_context_length",
	"paramEstimate",
] as const;

const floatFields = new Set<keyof ActiveModel>(["size_gb", "paramEstimate"]);

export function activeModelsJson(models: ActiveModel[]): string {
	if (models.length === 0) {
		return "[]";
	}
	const lines = ["["];
	models.forEach((model, index) => {
		const comma = index === models.length - 1 ? "" : ",";
		lines.push("  {");
		fields.forEach((field, fieldIndex) => {
			const fieldComma = fieldIndex === fields.length - 1 ? "" : ",";
			lines.push(
				`    ${JSON.stringify(field)}: ${fieldValue(model, field)}${fieldComma}`,
			);
		});
		lines.push(`  }${comma}`);
	});
	lines.push("]");
	return lines.join("\n");
}

function fieldValue(model: ActiveModel, field: keyof ActiveModel): string {
	const value = model[field];
	if (value === null) {
		return "null";
	}
	if (typeof value === "number") {
		return floatFields.has(field) ? formatPythonFloat(value) : String(value);
	}
	return pythonString(value);
}

function formatPythonFloat(value: number): string {
	const text = JSON.stringify(value);
	if (!text.includes(".") && !text.includes("e") && !text.includes("E")) {
		return `${text}.0`;
	}
	return text;
}

function pythonString(value: string): string {
	return JSON.stringify(value).replace(/[\u007f-\uffff]/g, (char) => {
		return `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
	});
}
