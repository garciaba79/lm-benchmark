// Letters, digits, hyphen, underscore, space, and period stay. Other characters become "-".
const safeNameKeep = /[a-zA-Z0-9\-_ .]/;

export function safeFilename(name: string): string {
	let cleaned = "";
	for (const char of name) {
		cleaned += safeNameKeep.test(char) ? char : "-";
	}
	return cleaned.replaceAll("  ", " ").trim().slice(0, 100);
}

// Python str.title(): a letter is uppercase only when the previous character is not cased.
export function pythonTitle(value: string): string {
	let result = "";
	let previousCased = false;
	for (const char of value) {
		if (!isCased(char)) {
			result += char;
			previousCased = false;
			continue;
		}
		result += previousCased ? char.toLowerCase() : char.toUpperCase();
		previousCased = true;
	}
	return result;
}

function isCased(char: string): boolean {
	return char.toLowerCase() !== char.toUpperCase();
}
