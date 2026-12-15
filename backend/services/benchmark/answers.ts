import { messages } from "../messages.js";
import { pythonFixed0, pythonRound } from "./format.js";
import { chatCompletion } from "./lmStudio.js";
import { nextPeak, ramUsedGb } from "./ram.js";
import { isRecord, type LooseRecord } from "./records.js";
import type { ChatMessage, Turn } from "./types.js";

export type AnswerResult = {
	ok: boolean;
	turns: Turn[];
	peakRamGb: number | null;
	error: string | null;
	avgTps: number;
	totalSeconds: number;
	questionTimes: number[];
};

export async function answerQuestions(
	modelKey: string,
	questions: readonly string[],
	systemPrompt: string | null,
	inference: LooseRecord,
	contextLength: number | null,
	peakRamGb: number | null,
): Promise<AnswerResult> {
	const messages: ChatMessage[] = [];
	if (systemPrompt) {
		messages.push({ role: "system", content: systemPrompt });
	}
	const turns: Turn[] = [];
	const questionTimes: number[] = [];
	const tpsValues: number[] = [];
	let peak = peakRamGb;
	try {
		for (const question of questions) {
			messages.push({ role: "user", content: question });
			const started = Date.now();
			const response = await chatCompletion(modelKey, messages, inference);
			const elapsed = (Date.now() - started) / 1000;
			peak = nextPeak(peak, ramUsedGb());
			const parsed = parseReply(response, elapsed, contextLength);
			messages.push({ role: "assistant", content: parsed.assistant });
			if (parsed.tps !== null) {
				tpsValues.push(parsed.tps);
			}
			questionTimes.push(parsed.generationSeconds);
			turns.push({
				user: question,
				assistant: parsed.assistant,
				statsLine: parsed.statsLine,
			});
		}
		const avgTps = tpsValues.length
			? tpsValues.reduce((sum, value) => sum + value, 0) / tpsValues.length
			: 0;
		const totalSeconds = questionTimes.reduce((sum, value) => sum + value, 0);
		return {
			ok: true,
			turns,
			peakRamGb: peak,
			error: null,
			avgTps,
			totalSeconds,
			questionTimes,
		};
	} catch (error) {
		return {
			ok: false,
			turns: [],
			peakRamGb: peak,
			error: error instanceof Error ? error.message : String(error),
			avgTps: 0,
			totalSeconds: 0,
			questionTimes: [],
		};
	}
}

type ParsedReply = {
	assistant: string;
	generationSeconds: number;
	tps: number | null;
	statsLine: string;
};

function parseReply(
	response: unknown,
	elapsed: number,
	contextLength: number | null,
): ParsedReply {
	const record = isRecord(response) ? response : {};
	const choice = Array.isArray(record.choices) ? record.choices[0] : undefined;
	const message =
		isRecord(choice) && isRecord(choice.message) ? choice.message : null;
	if (!message || typeof message.content !== "string") {
		throw new Error(messages.run.replyNotText);
	}
	const assistant = message.content.trim();
	const usage = isRecord(record.usage) ? record.usage : {};
	const stats = isRecord(record.stats) ? record.stats : {};
	const completionTokens =
		typeof usage.completion_tokens === "number" ? usage.completion_tokens : 0;
	const totalTokens =
		typeof usage.total_tokens === "number" ? usage.total_tokens : 0;
	const generationSeconds =
		typeof stats.generation_time === "number" ? stats.generation_time : elapsed;
	let tps =
		typeof stats.tokens_per_second === "number"
			? stats.tokens_per_second
			: null;
	if (tps === null && generationSeconds && completionTokens) {
		tps = completionTokens / generationSeconds;
	}
	let percent = 0;
	if (contextLength && totalTokens) {
		percent = pythonRound((totalTokens / contextLength) * 100);
	}
	const parts: string[] = [];
	if (tps !== null) {
		parts.push(`${pythonFixed0(tps)} t/s`);
	}
	if (completionTokens) {
		parts.push(`${completionTokens} tokens`);
	}
	parts.push(`${pythonFixed0(generationSeconds)}s`);
	if (percent) {
		parts.push(`${percent}%`);
	}
	return {
		assistant,
		generationSeconds,
		tps,
		statsLine: parts.join(", "),
	};
}
