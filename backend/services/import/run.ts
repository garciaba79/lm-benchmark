/**
 * Import scenarios/ and results/ into MongoDB.
 *
 * JSON is the source. Markdown fills a transcript or evaluation only when
 * the matching JSON is missing or incomplete. One document is prepared per
 * identity. When the files contain more than one, the latest date is kept.
 * A document already stored is left as it is. archive/ is not read.
 *
 * An evaluation matches a result when the scenario, local model key, and
 * local calendar day are the same. The judge's clock and the transcript
 * clock are different events, so the full timestamp is not compared.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
	type AnyBulkWriteOperation,
	type Collection,
	type Document,
	type Filter,
	MongoBulkWriteError,
} from "mongodb";
import { DocumentSource } from "../../../shared/types/common.js";
import { ScenarioStatus } from "../../../shared/types/scenario.js";
import { StatsScope } from "../../../shared/types/stats.js";
import { getDb } from "../../db/connection.js";
import { withDocumentId } from "../../db/documentId.js";
import { isRecord, parseJson } from "../../db/documents.js";
import { collections, ensureIndexes } from "../../db/setup-indexes.js";
import { jobStore } from "../../db/store.js";
import { evaluationSection } from "../benchmark/transcriptView.js";
import { config } from "../config.js";
import { extractParamsNumber } from "../models/extractParamsNumber.js";
import { profilesWithParamsNumber } from "../models/profileRecord.js";
import { type JobHandle, JobType, startJob } from "../process/job.js";
import { safeFilename } from "../scenarios/names.js";
import { fileRunStorage } from "../storage/runFiles.js";
import { fileScenarioStorage } from "../storage/scenarioFiles.js";
import { errorText } from "../utils.js";
import {
	calendarDay,
	isoFromMillis,
	parseDate,
	versionMillis,
} from "./dates.js";
import {
	conversationFromMarkdown,
	helperText,
	isEvaluationJson,
	isEvaluationMarkdown,
	isTranscriptJson,
	isTranscriptMarkdown,
	judgeModelFromName,
	scenarioParts,
	scoresFromMarkdown,
	scoreTableKeys,
	transcriptRecord,
} from "./parse.js";

export type ImportOptions = {
	dryRun?: boolean;
};

export type ImportCounts = {
	models: number;
	scenarios: number;
	results: number;
	stats: number;
	scores: number;
	evaluations: number;
	meta: number;
};

export type UnmatchedEvaluation = {
	scenario: string;
	model: string;
	day: string;
	keys: string[];
};

export type ImportReport = {
	inserted: ImportCounts;
	skipped: ImportCounts;
	issues: string[];
	unmatched: UnmatchedEvaluation[];
	categoryAdded: number;
	dateRule: string;
	dryRun: boolean;
};

type Log = (line: string) => void;

type DatedResult = {
	scenario: string;
	key: string;
	day: string;
};

const dateRule =
	"Evaluations match results by scenario, local model key, and local calendar day (YYYY-MM-DD). Full timestamps are not compared.";

export function run(options: ImportOptions = {}): JobHandle {
	return startJob(
		async (log) => {
			const report = await importLibrary(options, log);
			for (const line of reportLines(report)) {
				log(line);
			}
		},
		{
			type: JobType.Import,
			jobs: jobStore(),
			dryRun: options.dryRun === true,
		},
	);
}

export async function importLibrary(
	options: ImportOptions = {},
	log: Log = () => {},
): Promise<ImportReport> {
	const report = emptyReport();
	log("Reading scenarios and results.");
	const prepared = await readFiles(report.issues, log);
	if (options.dryRun) {
		report.dryRun = true;
		report.inserted = prepared.counts;
		report.unmatched = matchEvaluations(prepared.results, prepared.evaluations);
		log("Dry run. Nothing was written.");
		return report;
	}
	log("Updating indexes.");
	await ensureIndexes();
	const db = await getDb();
	log(`Connected to ${db.databaseName}.`);
	await writeAll(db, prepared, report, log);
	report.categoryAdded = await addMissingCategories(db);
	const storedResults = await resultDays(db);
	const storedEvaluations = await evaluationDays(db);
	report.unmatched = matchEvaluations(storedResults, storedEvaluations);
	return report;
}

type Prepared = {
	counts: ImportCounts;
	results: DatedResult[];
	evaluations: PreparedEvaluation[];
	documents: {
		models: Record<string, unknown>[];
		scenarios: Record<string, unknown>[];
		results: Record<string, unknown>[];
		stats: Record<string, unknown>[];
		scores: Record<string, unknown>[];
		evaluations: Record<string, unknown>[];
		meta: Record<string, unknown>[];
	};
};

type PreparedEvaluation = {
	scenario: string;
	model: string;
	day: string;
	keys: string[];
};

async function readFiles(issues: string[], log: Log): Promise<Prepared> {
	const documents = {
		models: [] as Record<string, unknown>[],
		scenarios: [] as Record<string, unknown>[],
		results: [] as Record<string, unknown>[],
		stats: [] as Record<string, unknown>[],
		scores: [] as Record<string, unknown>[],
		evaluations: [] as Record<string, unknown>[],
		meta: [] as Record<string, unknown>[],
	};
	const results: DatedResult[] = [];
	const evaluations: PreparedEvaluation[] = [];
	const modelRows = new Map<string, Record<string, unknown>>();
	const seenScenarios = new Set<string>();
	const helpers = new Map<string, string>();

	for (const root of resultRoots()) {
		for (const directory of scenarioDirectories(root)) {
			const scenarioId = relativeId(root, directory);
			if (!scenarioId) {
				continue;
			}
			readResultDirectory(
				directory,
				scenarioId,
				issues,
				documents,
				results,
				evaluations,
				modelRows,
				helpers,
			);
			seenScenarios.add(scenarioId);
		}
	}
	readRootStats(issues, documents);
	await readScenarioDefinitions(seenScenarios, helpers, issues, documents);
	readCatalogHelper(issues, documents);
	for (const [key, row] of modelRows) {
		documents.models.push(modelDocument(key, row));
	}
	documents.models = dedupeDocuments(documents.models, ["key"], issues);
	documents.scenarios = dedupeDocuments(
		documents.scenarios,
		["scenario"],
		issues,
	);
	documents.results = dedupeDocuments(
		documents.results,
		["scenario", "key"],
		issues,
	);
	documents.stats = dedupeDocuments(
		documents.stats,
		["scope", "scenario", "run_time"],
		issues,
	);
	documents.scores = dedupeDocuments(
		documents.scores,
		["scenario", "judge_model", "provider"],
		issues,
	);
	documents.evaluations = dedupeDocuments(
		documents.evaluations,
		["scenario", "model", "provider"],
		issues,
	);
	documents.meta = dedupeDocuments(documents.meta, ["name"], issues);
	log(
		`Read ${documents.results.length} transcripts, ${documents.evaluations.length} evaluations, ${documents.scenarios.length} scenarios.`,
	);
	return {
		counts: {
			models: documents.models.length,
			scenarios: documents.scenarios.length,
			results: documents.results.length,
			stats: documents.stats.length,
			scores: documents.scores.length,
			evaluations: documents.evaluations.length,
			meta: documents.meta.length,
		},
		results: datedResultsFrom(documents.results),
		evaluations: datedEvaluationsFrom(documents.evaluations),
		documents,
	};
}

function readResultDirectory(
	directory: string,
	scenarioId: string,
	issues: string[],
	documents: Prepared["documents"],
	results: DatedResult[],
	evaluations: PreparedEvaluation[],
	modelRows: Map<string, Record<string, unknown>>,
	helpers: Map<string, string>,
): void {
	const names = fileNames(directory);
	const models = readModelRows(path.join(directory, "models.json"), issues);
	for (const [key, row] of models) {
		rememberModel(modelRows, key, row);
	}
	const transcripts = pairTranscripts(names);
	for (const pair of transcripts) {
		const imported = readTranscript(
			directory,
			scenarioId,
			pair,
			models,
			issues,
		);
		if (!imported) {
			continue;
		}
		documents.results.push(imported.document);
		results.push(imported.dated);
	}
	const stats = readStatsFile(directory, scenarioId, issues);
	if (stats) {
		documents.stats.push(stats);
	}
	const scores = readScores(directory, scenarioId, names, models, issues);
	if (scores) {
		documents.scores.push(scores.document);
	}
	for (const evaluation of readEvaluations(
		directory,
		scenarioId,
		names,
		models,
		issues,
	)) {
		documents.evaluations.push(evaluation.document);
		evaluations.push(evaluation.dated);
	}
	const helper = readHelper(directory, names);
	if (helper && !helpers.has(scenarioId)) {
		helpers.set(scenarioId, helper);
	}
}

async function readScenarioDefinitions(
	seenScenarios: Set<string>,
	helpers: Map<string, string>,
	issues: string[],
	documents: Prepared["documents"],
): Promise<void> {
	const catalog = readCatalog(issues);
	const ids = await fileScenarioStorage.scenarioIds();
	for (const scenarioId of ids) {
		seenScenarios.delete(scenarioId);
		const document = await scenarioDocument(
			scenarioId,
			catalog.get(scenarioId) ?? null,
			helpers.get(scenarioId) ?? null,
			issues,
		);
		if (document) {
			documents.scenarios.push(document);
		}
	}
	for (const scenarioId of seenScenarios) {
		const { category, scenarioName } = scenarioParts(scenarioId);
		if (!category) {
			issues.push(`${scenarioId}: category is missing`);
		}
		const created = newestCreated(
			documents.results.filter((item) => item.scenario === scenarioId),
		);
		if (!created) {
			issues.push(`${scenarioId}: scenario date is missing`);
			continue;
		}
		issues.push(`${scenarioId}: test.json is missing`);
		documents.scenarios.push({
			scenario: scenarioId,
			name: scenarioName,
			description: "",
			ready: false,
			status: ScenarioStatus.None,
			last_run: null,
			created,
			catalog: false,
			category,
			scenario_name: scenarioName,
			source: DocumentSource.File,
		});
	}
}

async function scenarioDocument(
	scenarioId: string,
	catalog: Record<string, unknown> | null,
	helper: string | null,
	issues: string[],
): Promise<Record<string, unknown> | null> {
	const { category, scenarioName } = scenarioParts(scenarioId);
	if (!category) {
		issues.push(`${scenarioId}: category is missing`);
	}
	let inputs: Awaited<ReturnType<typeof fileRunStorage.loadInputs>> | null =
		null;
	try {
		inputs = await fileRunStorage.loadInputs(scenarioId);
	} catch (error) {
		issues.push(`${scenarioId}: ${errorText(error)}`);
	}
	const testPath = path.join(
		config.paths.scenariosDir,
		...scenarioId.split("/"),
		"test.json",
	);
	const dated = scenarioDate(catalog?.last_run, testPath, scenarioId, issues);
	if (!dated) {
		return null;
	}
	const questions = inputs?.questions ?? [];
	if (questions.length === 0) {
		issues.push(`${scenarioId}: questions are missing`);
	}
	const name =
		text(catalog?.name) ||
		text(isRecord(inputs?.testInfo) ? inputs.testInfo.name : "") ||
		scenarioName;
	if (
		!text(catalog?.name) &&
		!text(isRecord(inputs?.testInfo) ? inputs?.testInfo.name : "")
	) {
		issues.push(`${scenarioId}: scenario name is missing`);
	}
	const historic = readOptionalJson(
		path.join(config.paths.resultsDir, ...scenarioId.split("/"), "models.json"),
		issues,
	);
	const testMd = readOptionalText(
		path.join(config.paths.resultsDir, ...scenarioId.split("/"), "test.md"),
	);
	const section = testMd ? evaluationSection(testMd) : "";
	const contextSize = contextSizeFrom(inputs?.inference);
	const document: Record<string, unknown> = {
		scenario: scenarioId,
		name,
		description: text(catalog?.description),
		ready: catalog?.ready === true,
		status: text(catalog?.status) || "none",
		last_run: text(catalog?.last_run) || null,
		created: dated.created,
		catalog: true,
		position: typeof catalog?.position === "number" ? catalog.position : null,
		questions,
		test: inputs?.testInfo ?? null,
		system_prompt: inputs?.systemText ?? null,
		...(contextSize === null ? {} : { context_size: contextSize }),
		category,
		scenario_name: scenarioName,
		source: DocumentSource.File,
	};
	if (Array.isArray(historic)) {
		document.historic_models = profilesWithParamsNumber(historic);
	}
	if (helper) {
		document.helper_summary = helper;
	}
	if (section.trim()) {
		document.evaluation_section = section;
	}
	return document;
}

function readTranscript(
	directory: string,
	scenarioId: string,
	pair: { json: string | null; markdown: string | null },
	models: Map<string, Record<string, unknown>>,
	issues: string[],
): { document: Record<string, unknown>; dated: DatedResult } | null {
	const jsonPath = pair.json ? path.join(directory, pair.json) : null;
	const markdownPath = pair.markdown
		? path.join(directory, pair.markdown)
		: null;
	const label = jsonPath ?? markdownPath ?? directory;
	let json: unknown = null;
	if (jsonPath) {
		json = readOptionalJson(jsonPath, issues);
	}
	const markdown = markdownPath ? readOptionalText(markdownPath) : null;
	const parsed = transcriptRecord(json, markdown);
	for (const field of parsed.missing) {
		if (field === "created") {
			continue;
		}
		issues.push(`${label}: missing ${field}`);
	}
	if (!parsed.record || typeof parsed.record.key !== "string") {
		return null;
	}
	const stampPath = jsonPath ?? markdownPath;
	const mtime = stampPath ? fileMtime(stampPath) : Date.now();
	const dated = createdStamp(parsed.record.created, mtime);
	if (!text(parsed.record.created)) {
		issues.push(`${label}: missing created; used the file modification time`);
	}
	const key = parsed.record.key;
	const row = models.get(key) ?? null;
	if (!row) {
		issues.push(`${label}: model settings are missing for ${key}`);
	}
	const document: Record<string, unknown> = {
		...parsed.record,
		key,
		scenario: scenarioId,
		created: dated.created,
		finished_ms: Math.round(dated.millis),
		model: modelSnapshot(key, parsed.record, row),
		file: `${safeFilename(key)}.md`,
		source: DocumentSource.File,
	};
	if (
		document.context_length === undefined &&
		typeof parsed.record.context_length !== "number"
	) {
		document.context_length = null;
	}
	return {
		document,
		dated: { scenario: scenarioId, key, day: dated.day },
	};
}

function readEvaluations(
	directory: string,
	scenarioId: string,
	names: string[],
	models: Map<string, Record<string, unknown>>,
	issues: string[],
): { document: Record<string, unknown>; dated: PreparedEvaluation }[] {
	const index = readEvaluationIndex(directory, issues);
	const jsonNames = names.filter(isEvaluationJson);
	const markdownNames = names.filter(isEvaluationMarkdown);
	const used = new Set<string>();
	const found: {
		document: Record<string, unknown>;
		dated: PreparedEvaluation;
	}[] = [];
	for (const name of jsonNames) {
		const filePath = path.join(directory, name);
		const parsed = readOptionalJson(filePath, issues);
		const markdownName = name.replace(/\.json$/, ".md");
		used.add(name);
		if (names.includes(markdownName)) {
			used.add(markdownName);
		}
		const record = isRecord(parsed) ? parsed : null;
		const messages = Array.isArray(record?.messages)
			? record.messages
			: conversationFromMarkdown(
					readOptionalText(path.join(directory, markdownName)) ?? "",
				);
		if (!record || messages.length === 0) {
			issues.push(`${filePath}: evaluation JSON is incomplete`);
			if (messages.length === 0) {
				continue;
			}
		}
		const model = text(record?.model) || judgeModelFromName(name) || "";
		if (!model) {
			issues.push(`${filePath}: missing judge model`);
			continue;
		}
		const updated = index.get(name) ?? fileMtime(filePath) / 1000;
		const keys = evaluatedKeys(record, messages);
		found.push(
			evaluationDocument(
				scenarioId,
				model,
				name,
				updated,
				record,
				messages,
				keys,
			),
		);
	}
	for (const name of markdownNames) {
		if (used.has(name)) {
			continue;
		}
		const filePath = path.join(directory, name);
		const text = readOptionalText(filePath) ?? "";
		let messages = conversationFromMarkdown(text);
		if (messages.length === 0) {
			const body = text.replace(/^#[^\n]*\n+/, "").trim();
			if (!body) {
				issues.push(`${filePath}: evaluation markdown has no messages`);
				continue;
			}
			issues.push(`${filePath}: evaluation markdown has no speaker turns`);
			messages = [{ role: "user", content: body }];
		}
		const model = judgeModelFromName(name);
		const rawKeys = scoreTableKeys(text);
		const keys = scoreKeys(
			rawKeys.map((key) => ({ key })),
			models,
			filePath,
			issues,
		);
		if (rawKeys.length === 0) {
			issues.push(`${filePath}: score table is missing`);
		}
		found.push(
			evaluationDocument(
				scenarioId,
				model,
				name,
				fileMtime(filePath) / 1000,
				null,
				messages,
				keys,
			),
		);
	}
	return found;
}

function evaluationDocument(
	scenarioId: string,
	model: string,
	file: string,
	updated: number,
	record: Record<string, unknown> | null,
	messages: unknown[],
	keys: string[],
): { document: Record<string, unknown>; dated: PreparedEvaluation } {
	const millis = updated > 1_000_000_000_000 ? updated : updated * 1000;
	const document: Record<string, unknown> = {
		...(record ?? {}),
		scenario: scenarioId,
		model,
		file: file.endsWith(".md") ? file.replace(/\.md$/, ".json") : file,
		updated,
		created: isoFromMillis(millis),
		messages,
		source: DocumentSource.File,
	};
	if (!Array.isArray(document.evaluated_keys)) {
		document.evaluated_keys = keys;
	}
	applyImportedJudge(document, "model");
	const storedModel =
		typeof document.model === "string" && document.model.trim()
			? document.model
			: model;
	return {
		document,
		dated: {
			scenario: scenarioId,
			model: storedModel,
			day: calendarDay(millis),
			keys: keys.length > 0 ? keys : evaluatedKeys(record, messages),
		},
	};
}

/**
 * Imported reports were scored with Grok grok-4.3.
 * Remove this fallback when the developer approves real provider data on import.
 */
function applyImportedJudge(
	document: Record<string, unknown>,
	modelField: "model" | "judge_model",
): void {
	const provider = document.provider;
	if (typeof provider !== "string" || provider.trim() === "") {
		document.provider = "grok_api";
	}
	const stored = document[modelField];
	if (typeof stored !== "string" || stored.trim() === "") {
		document[modelField] = "grok-4.3";
	}
}

function readScores(
	directory: string,
	scenarioId: string,
	names: string[],
	models: Map<string, Record<string, unknown>>,
	issues: string[],
): { document: Record<string, unknown> } | null {
	const jsonPath = path.join(directory, "results.json");
	if (names.includes("results.json")) {
		const parsed = readOptionalJson(jsonPath, issues);
		if (!isRecord(parsed) || !Array.isArray(parsed.models)) {
			issues.push(`${jsonPath}: score record is incomplete`);
		} else {
			const index = readEvaluationIndex(directory, issues);
			const updated = [...index.values()][0];
			const millis =
				typeof updated === "number" ? updated * 1000 : fileMtime(jsonPath);
			const document: Record<string, unknown> = {
				...parsed,
				scenario: scenarioId,
				created: isoFromMillis(millis),
				source: DocumentSource.File,
			};
			applyImportedJudge(document, "judge_model");
			return { document };
		}
	}
	if (!names.includes("results.md")) {
		return null;
	}
	const markdownPath = path.join(directory, "results.md");
	const text = readOptionalText(markdownPath) ?? "";
	const scores = scoresFromMarkdown(text);
	if (!scores) {
		return null;
	}
	const rows = scores.rows.map((row) => ({
		...row,
		key: resolveModelKey(row.key, models, markdownPath, issues),
	}));
	const document: Record<string, unknown> = {
		version: 1,
		scenario: scenarioId,
		judge_model: judgeFromNames(names),
		summary: scores.summary,
		takeaways: [],
		practical: [],
		notes: [],
		models: rows,
		created: isoFromMillis(fileMtime(markdownPath)),
		source: DocumentSource.File,
	};
	applyImportedJudge(document, "judge_model");
	return { document };
}

function readStatsFile(
	directory: string,
	scenarioId: string,
	issues: string[],
): Record<string, unknown> | null {
	const filePath = path.join(directory, "stats.json");
	const parsed = readOptionalJson(filePath, issues);
	if (!isRecord(parsed)) {
		return null;
	}
	if (typeof parsed.run_time !== "string" || !parsed.run_time) {
		issues.push(`${filePath}: missing run_time`);
		parsed.run_time = isoFromMillis(fileMtime(filePath));
	}
	return {
		...parsed,
		scope: StatsScope.Scenario,
		scenario: scenarioId,
		source: DocumentSource.File,
	};
}

function readRootStats(
	issues: string[],
	documents: Prepared["documents"],
): void {
	const filePath = config.paths.rootStatsJson;
	const parsed = readOptionalJson(filePath, issues);
	if (!isRecord(parsed)) {
		return;
	}
	if (typeof parsed.run_time !== "string" || !parsed.run_time) {
		issues.push(`${filePath}: missing run_time`);
		parsed.run_time = isoFromMillis(fileMtime(filePath));
	}
	documents.stats.push({
		...parsed,
		scope: StatsScope.Root,
		scenario: null,
		source: DocumentSource.File,
	});
}

function readCatalogHelper(
	issues: string[],
	documents: Prepared["documents"],
): void {
	const jsonPath = config.paths.scenariosInfoJson;
	const parsed = readOptionalJson(jsonPath, []);
	let summary = "";
	if (isRecord(parsed) && typeof parsed.helper_summary === "string") {
		summary = parsed.helper_summary.trim();
	} else {
		summary = helperText(readOptionalText(config.paths.scenariosInfoMd) ?? "");
	}
	if (!summary) {
		issues.push("scenarios/info: helper summary is missing");
		return;
	}
	documents.meta.push({
		name: "scenarios_helper",
		helper_summary: summary,
		source: DocumentSource.File,
	});
}

function readCatalog(issues: string[]): Map<string, Record<string, unknown>> {
	const catalog = new Map<string, Record<string, unknown>>();
	const parsed = readOptionalJson(config.paths.scenariosJson, issues);
	if (!Array.isArray(parsed)) {
		issues.push("scenarios/scenarios.json: catalog is missing");
		return catalog;
	}
	parsed.forEach((item, position) => {
		if (
			!isRecord(item) ||
			typeof item.scenario !== "string" ||
			!item.scenario
		) {
			issues.push(
				`scenarios/scenarios.json: row ${position} is missing scenario`,
			);
			return;
		}
		catalog.set(item.scenario, { ...item, position });
	});
	return catalog;
}

async function writeAll(
	db: Awaited<ReturnType<typeof getDb>>,
	prepared: Prepared,
	report: ImportReport,
	log: Log,
): Promise<void> {
	log("Writing models.");
	report.inserted.models = await insertNew(
		db.collection(collections.models),
		prepared.documents.models,
		(document) => ({ key: document.key }),
		report,
		"models",
	);
	log("Writing scenarios.");
	report.inserted.scenarios = await insertNew(
		db.collection(collections.scenarios),
		prepared.documents.scenarios,
		(document) => ({
			scenario: document.scenario,
		}),
		report,
		"scenarios",
	);
	log("Writing results.");
	report.inserted.results = await insertNew(
		db.collection(collections.results),
		prepared.documents.results,
		(document) => ({
			scenario: document.scenario,
			key: document.key,
		}),
		report,
		"results",
	);
	log("Writing stats.");
	report.inserted.stats = await insertNew(
		db.collection(collections.stats),
		prepared.documents.stats,
		(document) => ({
			scope: document.scope,
			scenario: document.scenario,
			run_time: document.run_time,
		}),
		report,
		"stats",
	);
	log("Writing scores.");
	report.inserted.scores = await insertNew(
		db.collection(collections.scores),
		prepared.documents.scores,
		(document) => ({
			scenario: document.scenario,
			judge_model: document.judge_model ?? null,
			provider: document.provider ?? null,
		}),
		report,
		"scores",
	);
	log("Writing evaluations.");
	report.inserted.evaluations = await insertNew(
		db.collection(collections.evaluations),
		prepared.documents.evaluations,
		(document) => ({
			scenario: document.scenario,
			model: document.model,
			provider: document.provider ?? null,
		}),
		report,
		"evaluations",
	);
	log("Writing meta.");
	report.inserted.meta = await insertNew(
		db.collection(collections.meta),
		prepared.documents.meta,
		(document) => ({ name: document.name }),
		report,
		"meta",
	);
}

async function insertNew(
	collection: Collection<Document>,
	documents: Record<string, unknown>[],
	filterOf: (document: Record<string, unknown>) => Record<string, unknown>,
	report: ImportReport,
	name: keyof ImportCounts,
): Promise<number> {
	let inserted = 0;
	let skipped = 0;
	const chunk = 100;
	for (let index = 0; index < documents.length; index += chunk) {
		const slice = documents.slice(index, index + chunk);
		const operations: AnyBulkWriteOperation<Document>[] = slice.map(
			(document) => {
				const stamped = withDocumentId(document);
				return {
					updateOne: {
						filter: filterOf(stamped) as Filter<Document>,
						update: { $setOnInsert: stamped as Document },
						upsert: true,
					},
				};
			},
		);
		try {
			const result = await collection.bulkWrite(operations, { ordered: false });
			inserted += result.upsertedCount;
			skipped += result.matchedCount;
		} catch (error) {
			if (!(error instanceof MongoBulkWriteError)) {
				throw error;
			}
			inserted += error.result?.upsertedCount ?? 0;
			skipped += error.result?.matchedCount ?? 0;
			for (const writeError of writeErrors(error)) {
				report.issues.push(`${name}: ${writeError.errmsg}`);
			}
		}
	}
	report.skipped[name] += skipped;
	return inserted;
}

async function addMissingCategories(
	db: Awaited<ReturnType<typeof getDb>>,
): Promise<number> {
	const documents = await db
		.collection(collections.scenarios)
		.find({ category: { $exists: false } })
		.toArray();
	let added = 0;
	for (const document of documents) {
		if (typeof document.scenario !== "string" || !document.scenario) {
			continue;
		}
		const parts = scenarioParts(document.scenario);
		await db.collection(collections.scenarios).updateOne(
			{ _id: document._id },
			{
				$set: {
					category: parts.category,
					scenario_name: parts.scenarioName,
				},
			},
		);
		added += 1;
	}
	return added;
}

async function resultDays(
	db: Awaited<ReturnType<typeof getDb>>,
): Promise<DatedResult[]> {
	const documents = await db
		.collection(collections.results)
		.find(
			{},
			{ projection: { scenario: 1, key: 1, created: 1, finished_ms: 1 } },
		)
		.toArray();
	const dated: DatedResult[] = [];
	for (const document of documents) {
		const millis =
			parseDate(document.created) ??
			(typeof document.finished_ms === "number" ? document.finished_ms : null);
		if (
			typeof document.scenario !== "string" ||
			typeof document.key !== "string" ||
			millis === null
		) {
			continue;
		}
		dated.push({
			scenario: document.scenario,
			key: document.key,
			day: calendarDay(millis),
		});
	}
	return dated;
}

async function evaluationDays(
	db: Awaited<ReturnType<typeof getDb>>,
): Promise<PreparedEvaluation[]> {
	const documents = await db
		.collection(collections.evaluations)
		.find(
			{},
			{
				projection: {
					scenario: 1,
					model: 1,
					created: 1,
					updated: 1,
					evaluated_keys: 1,
				},
			},
		)
		.toArray();
	const dated: PreparedEvaluation[] = [];
	for (const document of documents) {
		const millis =
			parseDate(document.created) ?? updatedMillis(document.updated);
		if (
			typeof document.scenario !== "string" ||
			typeof document.model !== "string" ||
			millis === null
		) {
			continue;
		}
		const keys = Array.isArray(document.evaluated_keys)
			? document.evaluated_keys.filter(
					(key): key is string => typeof key === "string" && !!key,
				)
			: [];
		dated.push({
			scenario: document.scenario,
			model: document.model,
			day: calendarDay(millis),
			keys,
		});
	}
	return dated;
}

function matchEvaluations(
	results: readonly DatedResult[],
	evaluations: readonly PreparedEvaluation[],
): UnmatchedEvaluation[] {
	const days = new Set(
		results.map((result) => `${result.scenario}\0${result.key}\0${result.day}`),
	);
	const unmatched: UnmatchedEvaluation[] = [];
	for (const evaluation of evaluations) {
		if (evaluation.keys.length === 0) {
			unmatched.push({
				scenario: evaluation.scenario,
				model: evaluation.model,
				day: evaluation.day,
				keys: ["(no model keys on the evaluation)"],
			});
			continue;
		}
		const missing = evaluation.keys.filter(
			(key) => !days.has(`${evaluation.scenario}\0${key}\0${evaluation.day}`),
		);
		if (missing.length > 0) {
			unmatched.push({
				scenario: evaluation.scenario,
				model: evaluation.model,
				day: evaluation.day,
				keys: missing,
			});
		}
	}
	return unmatched;
}

function modelDocument(
	key: string,
	row: Record<string, unknown>,
): Record<string, unknown> {
	return {
		key,
		display_name: row.display_name ?? null,
		params: row.params ?? null,
		quant: row.quant ?? null,
		bits_per_weight: row.bits_per_weight ?? null,
		size_gb: row.size_gb ?? null,
		architecture: row.architecture ?? null,
		publisher: row.publisher ?? null,
		format: row.format ?? null,
		max_context_length: row.max_context_length ?? null,
		params_number: extractParamsNumber(
			typeof row.display_name === "string" ? row.display_name : null,
			typeof row.params === "string" ? row.params : null,
		),
		active: false,
		position: typeof row.position === "number" ? row.position : 1_000_000,
		source: DocumentSource.File,
	};
}

function scoreKeys(
	rows: { key: string }[],
	models: Map<string, Record<string, unknown>>,
	label: string,
	issues: string[],
): string[] {
	const keys: string[] = [];
	for (const row of rows) {
		const key = resolveModelKey(row.key, models, label, issues);
		if (key && !keys.includes(key)) {
			keys.push(key);
		}
	}
	return keys;
}

function resolveModelKey(
	cell: string,
	models: Map<string, Record<string, unknown>>,
	label: string,
	issues: string[],
): string {
	const cleaned = cell
		.trim()
		.replace(/\s+\((instruct|reasoning|thinking|agentic|other)\)\s*$/i, "");
	if (!cleaned) {
		return "";
	}
	if (models.has(cleaned)) {
		return cleaned;
	}
	const folded = cleaned.toLowerCase();
	for (const [key, row] of models) {
		if (key.toLowerCase() === folded) {
			return key;
		}
		const name =
			typeof row.display_name === "string" ? row.display_name.trim() : "";
		if (name.toLowerCase() === folded) {
			return key;
		}
	}
	if (models.size > 0) {
		issues.push(
			`${label}: score row does not match a model key: ${cell.trim()}`,
		);
	}
	return cleaned;
}

function modelSnapshot(
	key: string,
	transcript: Record<string, unknown>,
	row: Record<string, unknown> | null,
): Record<string, unknown> {
	const source = row ?? {};
	const context = transcript.context_length;
	return {
		key,
		display_name: source.display_name ?? transcript.display_name ?? null,
		params: source.params ?? null,
		quant: source.quant ?? null,
		bits_per_weight: source.bits_per_weight ?? null,
		size_gb: source.size_gb ?? null,
		architecture: source.architecture ?? null,
		publisher: source.publisher ?? null,
		format: source.format ?? null,
		max_context_length: source.max_context_length ?? null,
		params_number: extractParamsNumber(
			typeof source.display_name === "string"
				? source.display_name
				: typeof transcript.display_name === "string"
					? transcript.display_name
					: null,
			typeof source.params === "string" ? source.params : null,
		),
		context_length:
			typeof context === "number" ? context : (source.context_length ?? null),
		inference: isRecord(transcript.inference) ? transcript.inference : {},
	};
}

function rememberModel(
	models: Map<string, Record<string, unknown>>,
	key: string,
	row: Record<string, unknown>,
): void {
	if (!models.has(key)) {
		models.set(key, { ...row, key });
	}
}

function pairTranscripts(
	names: string[],
): { json: string | null; markdown: string | null }[] {
	const pairs = new Map<
		string,
		{ json: string | null; markdown: string | null }
	>();
	for (const name of names) {
		if (isTranscriptJson(name)) {
			const stem = name.slice(0, -".json".length);
			const pair = pairs.get(stem) ?? { json: null, markdown: null };
			pair.json = name;
			pairs.set(stem, pair);
		} else if (isTranscriptMarkdown(name)) {
			const stem = name.slice(0, -".md".length);
			const pair = pairs.get(stem) ?? { json: null, markdown: null };
			pair.markdown = name;
			pairs.set(stem, pair);
		}
	}
	return [...pairs.values()];
}

function readModelRows(
	filePath: string,
	issues: string[],
): Map<string, Record<string, unknown>> {
	const rows = new Map<string, Record<string, unknown>>();
	const parsed = readOptionalJson(filePath, issues);
	if (!Array.isArray(parsed)) {
		return rows;
	}
	for (const item of parsed) {
		if (!isRecord(item) || typeof item.key !== "string" || !item.key) {
			issues.push(`${filePath}: a model row is missing key`);
			continue;
		}
		rows.set(item.key, item);
	}
	return rows;
}

function readEvaluationIndex(
	directory: string,
	issues: string[],
): Map<string, number> {
	const index = new Map<string, number>();
	const parsed = readOptionalJson(path.join(directory, "evaluation.json"), []);
	if (!isRecord(parsed) || !Array.isArray(parsed.evaluations)) {
		return index;
	}
	for (const entry of parsed.evaluations) {
		if (!isRecord(entry) || typeof entry.file !== "string") {
			issues.push(`${directory}/evaluation.json: an entry is missing file`);
			continue;
		}
		if (typeof entry.updated === "number") {
			index.set(entry.file, entry.updated);
		}
	}
	return index;
}

function evaluatedKeys(
	record: Record<string, unknown> | null,
	messages: unknown[],
): string[] {
	if (record && Array.isArray(record.evaluated_keys)) {
		return record.evaluated_keys.filter(
			(key): key is string => typeof key === "string" && !!key,
		);
	}
	const text = messages
		.filter(isRecord)
		.map((message) =>
			typeof message.content === "string" ? message.content : "",
		)
		.join("\n");
	return scoresFromMarkdown(text)?.rows.map((row) => row.key) ?? [];
}

function createdStamp(
	value: unknown,
	mtime: number,
): { created: string; millis: number; day: string } {
	const parsed = parseDate(value);
	if (typeof value === "string" && value.trim() && parsed !== null) {
		return { created: value.trim(), millis: parsed, day: calendarDay(parsed) };
	}
	const millis = Math.round(mtime || Date.now());
	return {
		created: isoFromMillis(millis),
		millis,
		day: calendarDay(millis),
	};
}

function scenarioDate(
	lastRun: unknown,
	testPath: string,
	scenarioId: string,
	issues: string[],
): { created: string } | null {
	const parsed = parseDate(lastRun);
	if (typeof lastRun === "string" && lastRun.trim() && parsed !== null) {
		return { created: isoFromMillis(parsed) };
	}
	try {
		const millis = statSync(testPath).mtimeMs;
		if (!(typeof lastRun === "string" && lastRun.trim())) {
			issues.push(
				`${scenarioId}: last_run is missing; used test.json modification time`,
			);
		} else {
			issues.push(
				`${scenarioId}: last_run ${String(lastRun)} could not be parsed; used test.json modification time`,
			);
		}
		return { created: isoFromMillis(millis) };
	} catch (error) {
		issues.push(`${scenarioId}: ${errorText(error)}`);
		return null;
	}
}

function resultRoots(): string[] {
	return [config.paths.resultsDir];
}

function scenarioDirectories(root: string): string[] {
	const found: string[] = [];
	walk(root, found);
	return found;
}

function walk(directory: string, found: string[]): void {
	let entries: { name: string; isDirectory: () => boolean }[];
	try {
		entries = readdirSync(directory, { withFileTypes: true });
	} catch {
		return;
	}
	const names = entries
		.filter((entry) => !entry.isDirectory())
		.map((entry) => entry.name);
	if (
		names.some(
			(name) =>
				name === "models.json" ||
				isTranscriptJson(name) ||
				isTranscriptMarkdown(name),
		)
	) {
		found.push(directory);
	}
	for (const entry of entries) {
		if (entry.isDirectory()) {
			walk(path.join(directory, entry.name), found);
		}
	}
}

function relativeId(root: string, directory: string): string | null {
	const relative = path.relative(root, directory);
	if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
		return null;
	}
	return relative.split(path.sep).join("/");
}

function fileNames(directory: string): string[] {
	try {
		return readdirSync(directory);
	} catch {
		return [];
	}
}

function readHelper(directory: string, names: string[]): string | null {
	if (names.includes("info.json")) {
		const parsed = readOptionalJson(path.join(directory, "info.json"), []);
		if (isRecord(parsed) && typeof parsed.helper_summary === "string") {
			const summary = parsed.helper_summary.trim();
			if (summary) {
				return summary;
			}
		}
	}
	if (names.includes("info.md")) {
		const summary = helperText(
			readOptionalText(path.join(directory, "info.md")) ?? "",
		);
		return summary || null;
	}
	return null;
}

function readOptionalJson(filePath: string, issues: string[]): unknown {
	const text = readOptionalText(filePath);
	if (text === null) {
		return null;
	}
	try {
		return parseJson(text);
	} catch (error) {
		issues.push(`${filePath}: ${errorText(error)}`);
		return null;
	}
}

function readOptionalText(filePath: string): string | null {
	try {
		return readFileSync(filePath, "utf8");
	} catch {
		return null;
	}
}

function fileMtime(filePath: string): number {
	try {
		return statSync(filePath).mtimeMs;
	} catch {
		return Date.now();
	}
}

function judgeFromNames(names: string[]): string {
	const evaluation =
		names.find(isEvaluationJson) ?? names.find(isEvaluationMarkdown);
	return evaluation ? judgeModelFromName(evaluation) : "";
}

function emptyReport(): ImportReport {
	const counts = (): ImportCounts => ({
		models: 0,
		scenarios: 0,
		results: 0,
		stats: 0,
		scores: 0,
		evaluations: 0,
		meta: 0,
	});
	return {
		inserted: counts(),
		skipped: counts(),
		issues: [],
		unmatched: [],
		categoryAdded: 0,
		dateRule,
		dryRun: false,
	};
}

function reportLines(report: ImportReport): string[] {
	const verb = report.dryRun ? "Prepared" : "Inserted";
	const lines = [
		report.dryRun ? "Dry run finished." : "Import finished.",
		`Date rule: ${report.dateRule}`,
		`${verb} models ${report.inserted.models}, scenarios ${report.inserted.scenarios}, results ${report.inserted.results}, stats ${report.inserted.stats}, scores ${report.inserted.scores}, evaluations ${report.inserted.evaluations}, meta ${report.inserted.meta}.`,
		`Left existing models ${report.skipped.models}, scenarios ${report.skipped.scenarios}, results ${report.skipped.results}, stats ${report.skipped.stats}, scores ${report.skipped.scores}, evaluations ${report.skipped.evaluations}, meta ${report.skipped.meta}.`,
		`Category added on ${report.categoryAdded} scenario documents.`,
		`Missing fields and skipped files: ${report.issues.length}.`,
	];
	for (const issue of report.issues) {
		lines.push(`Missing: ${issue}`);
	}
	lines.push(`Unmatched evaluations: ${report.unmatched.length}.`);
	for (const evaluation of report.unmatched) {
		const keys =
			evaluation.keys.length > 12
				? `${evaluation.keys.slice(0, 12).join(", ")}, and ${evaluation.keys.length - 12} more`
				: evaluation.keys.join(", ");
		lines.push(
			`Unmatched ${evaluation.scenario} / ${evaluation.model} / ${evaluation.day}: ${keys}`,
		);
	}
	return lines;
}

function datedResultsFrom(
	documents: readonly Record<string, unknown>[],
): DatedResult[] {
	const dated: DatedResult[] = [];
	for (const document of documents) {
		const millis =
			parseDate(document.created) ??
			(typeof document.finished_ms === "number" ? document.finished_ms : null);
		if (
			typeof document.scenario !== "string" ||
			typeof document.key !== "string" ||
			millis === null
		) {
			continue;
		}
		dated.push({
			scenario: document.scenario,
			key: document.key,
			day: calendarDay(millis),
		});
	}
	return dated;
}

function datedEvaluationsFrom(
	documents: readonly Record<string, unknown>[],
): PreparedEvaluation[] {
	const dated: PreparedEvaluation[] = [];
	for (const document of documents) {
		const millis =
			parseDate(document.created) ?? updatedMillis(document.updated);
		if (
			typeof document.scenario !== "string" ||
			typeof document.model !== "string" ||
			millis === null
		) {
			continue;
		}
		dated.push({
			scenario: document.scenario,
			model: document.model,
			day: calendarDay(millis),
			keys: stringList(document.evaluated_keys),
		});
	}
	return dated;
}

function updatedMillis(value: unknown): number | null {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		return null;
	}
	return value > 1_000_000_000_000 ? value : value * 1000;
}

function stringList(value: unknown): string[] {
	if (!Array.isArray(value)) {
		return [];
	}
	return value.filter(
		(item): item is string => typeof item === "string" && !!item,
	);
}

function dedupeDocuments(
	documents: Record<string, unknown>[],
	fields: string[],
	issues: string[],
): Record<string, unknown>[] {
	const grouped = new Map<string, Record<string, unknown>>();
	for (const document of documents) {
		const id = fields.map((field) => String(document[field] ?? "")).join("\0");
		const current = grouped.get(id);
		if (!current) {
			grouped.set(id, document);
			continue;
		}
		if (laterDocument(document, current)) {
			grouped.set(id, document);
		}
		const label = fields
			.map((field) => `${field}=${String(document[field] ?? "")}`)
			.join(", ");
		issues.push(`duplicate ${label}; kept the latest`);
	}
	return [...grouped.values()];
}

function laterDocument(
	candidate: Record<string, unknown>,
	current: Record<string, unknown>,
): boolean {
	const candidateTime = versionMillis(candidate);
	const currentTime = versionMillis(current);
	if (candidateTime !== currentTime) {
		return candidateTime > currentTime;
	}
	return candidate.source !== "file" && current.source === "file";
}

function contextSizeFrom(value: unknown): number | null {
	if (!isRecord(value)) {
		return null;
	}
	const length = value.context_length;
	if (typeof length !== "number" || !Number.isFinite(length) || length <= 0) {
		return null;
	}
	return length;
}

function writeErrors(error: MongoBulkWriteError): { errmsg: string }[] {
	const errors = error.writeErrors;
	if (!errors) {
		return [];
	}
	const list = Array.isArray(errors) ? errors : [errors];
	return list.map((item) => ({
		errmsg: typeof item.errmsg === "string" ? item.errmsg : "write failed",
	}));
}

function newestCreated(
	results: readonly Record<string, unknown>[],
): string | null {
	let best: { created: string; millis: number } | null = null;
	for (const result of results) {
		const created = result.created;
		const millis = parseDate(created);
		if (typeof created !== "string" || millis === null) {
			continue;
		}
		if (!best || millis > best.millis) {
			best = { created, millis };
		}
	}
	return best?.created ?? null;
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
}
