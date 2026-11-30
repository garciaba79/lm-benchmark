// Python json.dumps defaults: indent 2, non-ASCII escaped, no trailing newline.
export function pythonJson(value: unknown): string {
	return JSON.stringify(value, null, 2).replace(/[\u007f-\uffff]/g, (char) => {
		return `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
	});
}
