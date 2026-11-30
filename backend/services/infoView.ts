export type HelperInfo = {
	helper_summary: string;
};

export function infoMarkdown(info: HelperInfo): string | null {
	const text = info.helper_summary.trim();
	if (!text) {
		return null;
	}
	return `# Info\n\n${text}\n`;
}
