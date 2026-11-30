import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config.js";

// Exclusive create so two processes cannot both pass the check. A dead owner
// is removed so a crashed run does not block the next one.
export function acquireWorkflowLock(
	name: string,
	busyMessage: string,
): () => void {
	const directory = path.dirname(config.paths.hardwarePath);
	mkdirSync(directory, { recursive: true });
	const lockPath = path.join(directory, `${name}.lock`);
	const payload = `${process.pid}\n`;
	for (;;) {
		try {
			writeFileSync(lockPath, payload, { flag: "wx" });
			break;
		} catch (error) {
			if (!isCode(error, "EEXIST")) {
				throw error;
			}
			const owner = readOwner(lockPath);
			if (owner !== null && alive(owner)) {
				throw new Error(busyMessage);
			}
			try {
				unlinkSync(lockPath);
			} catch (unlinkError) {
				if (!isCode(unlinkError, "ENOENT")) {
					throw new Error(busyMessage);
				}
			}
		}
	}
	let released = false;
	return () => {
		if (released) {
			return;
		}
		released = true;
		try {
			if (readOwner(lockPath) === process.pid) {
				unlinkSync(lockPath);
			}
		} catch {
			// The lock is already gone.
		}
	};
}

function readOwner(lockPath: string): number | null {
	try {
		const text = readFileSync(lockPath, "utf8").trim();
		if (!/^\d+$/.test(text)) {
			return null;
		}
		const pid = Number(text);
		return Number.isSafeInteger(pid) ? pid : null;
	} catch {
		return null;
	}
}

function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return isCode(error, "EPERM");
	}
}

function isCode(error: unknown, code: string): boolean {
	return (
		!!error &&
		typeof error === "object" &&
		"code" in error &&
		error.code === code
	);
}
