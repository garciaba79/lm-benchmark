/**
 * Encrypts provider keys before they are written to MongoDB.
 * The data key lives in the OS user profile, outside the repo and the database.
 */

import { execFile } from "node:child_process";
import crypto from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { SecretCipher } from "../../../shared/types/appSettings.js";

const execFileAsync = promisify(execFile);

let cachedKey: Buffer | null = null;

export function dataKeyPath(): string {
	const fromEnv = process.env.LOCALAPPDATA?.trim() ?? "";
	const base = fromEnv
		? fromEnv
		: process.platform === "win32"
			? path.join(os.homedir(), "AppData", "Local")
			: path.join(os.homedir(), ".config");
	return path.join(base, "lm-benchmark", "data-key");
}

export function isSecretCipher(value: unknown): value is SecretCipher {
	if (!value || typeof value !== "object") {
		return false;
	}
	const record = value as Record<string, unknown>;
	return (
		record.v === 1 &&
		typeof record.iv === "string" &&
		typeof record.tag === "string" &&
		typeof record.ciphertext === "string" &&
		record.iv.length > 0 &&
		record.tag.length > 0 &&
		record.ciphertext.length > 0
	);
}

export async function encryptSecret(plain: string): Promise<SecretCipher> {
	const key = await dataKey();
	const iv = crypto.randomBytes(12);
	const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
	const ciphertext = Buffer.concat([
		cipher.update(plain, "utf8"),
		cipher.final(),
	]);
	return {
		v: 1,
		iv: iv.toString("base64"),
		tag: cipher.getAuthTag().toString("base64"),
		ciphertext: ciphertext.toString("base64"),
	};
}

export async function decryptSecret(
	secret: SecretCipher | null,
): Promise<string | null> {
	if (!secret) {
		return null;
	}
	try {
		const key = await dataKey();
		const decipher = crypto.createDecipheriv(
			"aes-256-gcm",
			key,
			Buffer.from(secret.iv, "base64"),
		);
		decipher.setAuthTag(Buffer.from(secret.tag, "base64"));
		const plain = Buffer.concat([
			decipher.update(Buffer.from(secret.ciphertext, "base64")),
			decipher.final(),
		]);
		const text = plain.toString("utf8").trim();
		return text ? text : null;
	} catch {
		return null;
	}
}

async function dataKey(): Promise<Buffer> {
	if (cachedKey) {
		return cachedKey;
	}
	const file = dataKeyPath();
	await mkdir(path.dirname(file), { recursive: true });
	const existing = await readExisting(file);
	if (existing) {
		cachedKey = existing;
		return existing;
	}
	const created = crypto.randomBytes(32);
	try {
		await writeFile(file, created, { flag: "wx", mode: 0o600 });
	} catch (error) {
		if (!isAlreadyThere(error)) {
			throw error;
		}
		const raced = await readExisting(file);
		if (!raced) {
			throw new Error("The settings data key file is invalid.");
		}
		cachedKey = raced;
		return raced;
	}
	await restrictToCurrentUser(file);
	cachedKey = created;
	return created;
}

async function readExisting(file: string): Promise<Buffer | null> {
	try {
		const bytes = await readFile(file);
		if (bytes.length === 32) {
			return bytes;
		}
		throw new Error("The settings data key file is invalid.");
	} catch (error) {
		if (isMissing(error)) {
			return null;
		}
		throw error;
	}
}

async function restrictToCurrentUser(file: string): Promise<void> {
	if (process.platform !== "win32") {
		return;
	}
	const user = os.userInfo().username;
	if (!user) {
		return;
	}
	try {
		await execFileAsync(
			"icacls",
			[file, "/inheritance:r", "/grant:r", `${user}:(F)`],
			{ windowsHide: true },
		);
	} catch {
		// The file is already outside the repository. Keep the user's default ACL.
	}
}

function isMissing(error: unknown): boolean {
	return isCode(error, "ENOENT");
}

function isAlreadyThere(error: unknown): boolean {
	return isCode(error, "EEXIST");
}

function isCode(error: unknown, code: string): boolean {
	return (
		!!error &&
		typeof error === "object" &&
		"code" in error &&
		error.code === code
	);
}
