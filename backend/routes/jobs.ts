/**
 * Start and cancel a workflow in this API process.
 * The console listens to the same events the shell prints.
 * A second start of the same workflow in this process returns that job.
 * Any other live workflow returns 409.
 */

import type { Context, Hono } from "hono";
import {
	type EvaluationProviderId,
	evaluationProviderIds,
} from "../../shared/types/appSettings.js";
import { JobType } from "../../shared/types/job.js";
import { runningJob } from "../db/jobs.js";
import { run as runBenchmark } from "../services/benchmark/run.js";
import type { BenchmarkAction } from "../services/benchmark/types.js";
import { run as runEvaluate } from "../services/evaluate/run.js";
import { run as runImport } from "../services/import/run.js";
import { messages } from "../services/messages.js";
import { run as runModels } from "../services/models/run.js";
import {
	cancelJobById,
	findActive,
	type JobHandle,
} from "../services/process/job.js";
import { run as runScenarios } from "../services/scenarios/run.js";

const jobTypes = [
	JobType.Models,
	JobType.Scenarios,
	JobType.Benchmark,
	JobType.Evaluate,
	JobType.Import,
] as const;

export function registerJobRoutes(app: Hono): void {
	app.get("/api/jobs/current", async (c) => {
		const active = findActive();
		if (active) {
			return c.json({ job: active });
		}
		try {
			return c.json({ job: await runningJob() });
		} catch {
			return c.json({ job: null });
		}
	});
	app.post("/api/jobs/cancel", async (c) => {
		const id = await readCancelId(c);
		if (id === undefined) {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		const target = id || findActive()?.id;
		if (!target || !cancelJobById(target)) {
			return c.json({ error: messages.events.notRunning }, 409);
		}
		return c.json({ id: target });
	});
	app.post("/api/jobs", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		const request = parseStart(body);
		if (!request) {
			return c.json({ error: messages.events.invalidBody }, 400);
		}
		const existing = findActive(request.type);
		if (existing) {
			return c.json({
				id: existing.id,
				type: existing.type,
				alreadyRunning: true,
			});
		}
		if (findActive()) {
			return c.json({ error: messages.jobs.busy }, 409);
		}
		try {
			if (await runningJob()) {
				return c.json({ error: messages.jobs.busy }, 409);
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			return c.json({ error: message }, 503);
		}
		try {
			const handle = startRequested(request);
			return c.json(
				{ id: handle.id, type: request.type, alreadyRunning: false },
				202,
			);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			return c.json({ error: message }, 400);
		}
	});
}

type StartRequest = {
	type: JobType;
	dryRun: boolean;
	scenario?: string;
	scenarios?: string[];
	models?: string[];
	action?: BenchmarkAction;
	force?: boolean;
	batchSize?: number;
	provider?: EvaluationProviderId;
	model?: string;
};

function startRequested(request: StartRequest): JobHandle {
	if (request.type === JobType.Models) {
		return runModels({ dryRun: request.dryRun });
	}
	if (request.type === JobType.Scenarios) {
		return runScenarios({ dryRun: request.dryRun });
	}
	if (request.type === JobType.Benchmark) {
		return runBenchmark({
			dryRun: request.dryRun,
			scenario: request.scenario,
			scenarios: request.scenarios,
			models: request.models,
			action: request.action,
		});
	}
	if (request.type === JobType.Evaluate) {
		return runEvaluate({
			dryRun: request.dryRun,
			scenario: request.scenario,
			scenarios: request.scenarios,
			models: request.models,
			force: request.force,
			batchSize: request.batchSize,
			provider: request.provider,
			model: request.model,
		});
	}
	return runImport({ dryRun: request.dryRun });
}

function parseStart(value: unknown): StartRequest | null {
	if (!isRecord(value) || typeof value.type !== "string") {
		return null;
	}
	if (!jobTypes.includes(value.type as (typeof jobTypes)[number])) {
		return null;
	}
	const request: StartRequest = {
		type: value.type as JobType,
		dryRun: value.dryRun === true,
	};
	if ("scenario" in value && "scenarios" in value) {
		return null;
	}
	if ("scenario" in value) {
		if (typeof value.scenario !== "string" || !value.scenario.trim()) {
			return null;
		}
		request.scenario = value.scenario.trim();
	}
	if ("scenarios" in value) {
		const scenarios = stringList(value.scenarios);
		if (!scenarios) {
			return null;
		}
		request.scenarios = scenarios;
	}
	if ("models" in value) {
		const models = stringList(value.models);
		if (!models) {
			return null;
		}
		request.models = models;
	}
	if ("action" in value) {
		if (value.action !== "run" && value.action !== "update") {
			return null;
		}
		request.action = value.action;
	}
	if ("force" in value) {
		if (typeof value.force !== "boolean") {
			return null;
		}
		request.force = value.force;
	}
	if ("batchSize" in value) {
		if (
			typeof value.batchSize !== "number" ||
			!Number.isInteger(value.batchSize) ||
			value.batchSize < 1
		) {
			return null;
		}
		request.batchSize = value.batchSize;
	}
	const providerSet = "provider" in value;
	const modelSet = "model" in value;
	if (providerSet !== modelSet) {
		return null;
	}
	if (providerSet) {
		if (
			typeof value.provider !== "string" ||
			!evaluationProviderIds.includes(value.provider as EvaluationProviderId)
		) {
			return null;
		}
		if (typeof value.model !== "string" || !value.model.trim()) {
			return null;
		}
		request.provider = value.provider as EvaluationProviderId;
		request.model = value.model.trim();
	}
	return request;
}

async function readCancelId(c: Context): Promise<string | undefined> {
	const text = await c.req.text();
	if (!text.trim()) {
		return "";
	}
	try {
		const body: unknown = JSON.parse(text);
		if (!isRecord(body)) {
			return undefined;
		}
		if (body.id === undefined) {
			return "";
		}
		if (typeof body.id !== "string" || !body.id.trim()) {
			return undefined;
		}
		return body.id.trim();
	} catch {
		return undefined;
	}
}

function stringList(value: unknown): string[] | null {
	if (!Array.isArray(value) || value.length === 0) {
		return null;
	}
	const texts: string[] = [];
	const seen = new Set<string>();
	for (const item of value) {
		if (typeof item !== "string") {
			return null;
		}
		const text = item.trim();
		if (!text || seen.has(text)) {
			continue;
		}
		seen.add(text);
		texts.push(text);
	}
	if (texts.length === 0) {
		return null;
	}
	return texts;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
