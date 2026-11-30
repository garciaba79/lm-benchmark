// Python opens these files in text mode, which writes os.linesep.
export function pythonFileText(content: string): string {
	if (process.platform !== "win32") {
		return content;
	}
	return content.replaceAll("\n", "\r\n");
}
