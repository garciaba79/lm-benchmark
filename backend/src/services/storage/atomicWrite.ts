import {
	existsSync,
	mkdirSync,
	renameSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";

export type PendingWrite = {
	filePath: string;
	temporary: string;
	backup: string;
	hadOriginal: boolean;
};

export function stageWrite(filePath: string, content: string): PendingWrite {
	mkdirSync(path.dirname(filePath), { recursive: true });
	const temporary = `${filePath}.${process.pid}.tmp`;
	writeFileSync(temporary, content, "utf8");
	return {
		filePath,
		temporary,
		backup: `${filePath}.${process.pid}.bak`,
		hadOriginal: existsSync(filePath),
	};
}

function restoreWrite(item: PendingWrite): void {
	if (item.hadOriginal) {
		if (existsSync(item.filePath) && existsSync(item.backup)) {
			unlinkSync(item.filePath);
		}
		if (!existsSync(item.filePath) && existsSync(item.backup)) {
			renameSync(item.backup, item.filePath);
		}
	} else if (existsSync(item.filePath)) {
		unlinkSync(item.filePath);
	}
	if (existsSync(item.temporary)) {
		unlinkSync(item.temporary);
	}
}

export function commitWrites(pending: PendingWrite[]): void {
	const started: PendingWrite[] = [];
	try {
		for (const item of pending) {
			if (item.hadOriginal) {
				renameSync(item.filePath, item.backup);
			}
			started.push(item);
			renameSync(item.temporary, item.filePath);
		}
	} catch (error) {
		for (const item of started) {
			restoreWrite(item);
		}
		for (const item of pending) {
			if (existsSync(item.temporary)) {
				unlinkSync(item.temporary);
			}
		}
		throw error;
	}
	for (const item of pending) {
		if (!item.hadOriginal || !existsSync(item.backup)) {
			continue;
		}
		try {
			unlinkSync(item.backup);
		} catch (error) {
			if (!existsSync(item.filePath)) {
				throw error;
			}
		}
	}
}
