/** True when the text uses common Markdown marks the details view can render. */
export const hasMarkdown = (text: string): boolean => {
	const source = text.replaceAll("\r\n", "\n");
	if (/(^|\n)\s{0,3}#{1,6}\s/.test(source)) {
		return true;
	}
	if (/(^|\n)\s{0,3}([-*+]|\d+\.)\s/.test(source)) {
		return true;
	}
	if (/(^|\n)```/.test(source)) {
		return true;
	}
	if (/(^|\n)>\s/.test(source)) {
		return true;
	}
	if (/`[^`]+`/.test(source)) {
		return true;
	}
	if (/\*\*[^*]+\*\*/.test(source)) {
		return true;
	}
	if (/\[[^\]]+\]\([^)]+\)/.test(source)) {
		return true;
	}
	return false;
};
