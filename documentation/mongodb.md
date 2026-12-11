# MongoDB

Living description of the database. Collections and indexes come from `backend/db/setup-indexes.ts`. The connection helper is `backend/db/connection.ts`.

## Connection

`backend/db/connection.ts` reads two environment variables.

| Variable | Role |
| --- | --- |
| `MONGODB_URI` | Connection string. The helper throws if it is missing. |
| `MONGODB_DB_NAME` | Database name when it is set. Otherwise the helper uses the database in the URI path, then `lm_benchmark`. |

Docker Compose runs MongoDB 7 as `lm-benchmark-mongodb`. The host port is 10020. The database name is `lm_benchmark`.

From the repository root:

```bash
docker compose up -d
npx tsx backend/db/setup-indexes.ts
```

The index script loads `.env` from the repository root when `MONGODB_URI` is not already set. It is safe to run more than once.

## Collections

| Collection | Purpose | Indexes |
| --- | --- | --- |
| `models` | One model, with an active flag. Not versioned | `key_unique` on `key` (unique), `active` on `active` |
| `scenarios` | One document per scenario and date | `scenario_unique` on `scenario` and `created` (unique), `scenario` on `scenario`, `mode` on `mode`, `status` on `status` |
| `results` | One transcript per scenario, model, and date | `scenario_model_unique` on `scenario`, `key`, and `created` (unique), `model_key` on `key` |
| `stats` | Scenario and root stat snapshots, one per date | `scope_scenario_unique` on `scope`, `scenario`, and `run_time` (unique), `model_key` on `models.key` |
| `scores` | Judge score table, one document per scenario and date | `scenario_unique` on `scenario` and `created` (unique), `model_key` on `models.key` |
| `evaluations` | One judge conversation per scenario, judge, and date | `scenario_judge_unique` on `scenario`, `model`, and `updated` (unique) |
| `jobs` | One workflow run | `state_created` on `state` and `created`, `type_state_created` on `type`, `state`, and `created`, `created_desc` on `created` |
| `events` | Console lines worth keeping | `time_id` on `time` and `_id`, `dismissed_time` on `dismissed` and `time`, `job_time` on `jobId` and `time` |
| `notifications` | One completion or failure for a real command | `created_desc` on `created`, `seen` on `seen` |
| `meta` | Catalog helper, the latest hardware snapshot, and the last models refresh | `name_unique` on `name` (unique) |
| `settings` | One application settings document named `app` | `name_unique` on `name` (unique) |

## Document shapes

The TypeScript interfaces, enums, and types for these documents live in `shared/types`. The frontend imports them as `shared/types`. Backend files import a relative path ending in `.js`.

Every document stores its UUID in `_id`. MongoDB's built-in `_id` index is unique. A new insert assigns the UUID. Updating that same document keeps it. A new dated copy gets a new `_id`. The business keys below stay. `_id` is the lookup key for one document.

Wipe the database, run `npx tsx backend/db/setup-indexes.ts`, then `pnpm import-data`, so every stored `_id` is a UUID. An import into a database that already has those documents leaves the old copies unchanged.

- **models.** `_id` looks up the document. `key` is the unique business key. The collection is not versioned. `active` is true while LM Studio lists that model. `position` keeps the active-list order. Inactive models stay in the collection. Purge removes an inactive model only when no result, score, evaluation, scenario, or stats row still references its key. A model that appears only in `archive/` is stored with `active: false`. `publisher` is the string LM Studio returned. It stays empty until a successful refresh lists that model.
- **scenarios.** Several dated copies can share one scenario path. The unique key is `scenario` plus `created`. The newest parsed date is the current copy. `category` is the folder above the scenario, and `scenario_name` is the last folder. The scenario path stays the full folder path. The document `_id` is separate from that path. Questions, the test record, the system prompt, inference settings, the per-scenario helper summary, and `historic_models` live on the document. `catalog: true` marks a copy that belongs to the catalog. `pnpm scenarios` reads the question files. A change to the questions, test, system prompt, or inference inserts a new dated document. That copy keeps the helper summary and `deleted_at`. It does not keep historic models, the evaluation section, the results placeholder, or the previous status. Its status stays `none` until a result belongs to that copy. An unchanged definition updates the newest copy and leaves its `created` time in place. The scenario edit page does the same when no live result records that copy's `created` time. A live result with `scenario_version.created` makes the next edit insert a new dated copy instead. A result with no scenario version does not. The edit also rewrites the scenario folder's own files when that folder already exists. `deleted_at` is an ISO time set when that copy is marked for deletion. `mode` stays `none`, `update`, or `refresh`. Any stored inference number or text is custom. An empty object is the model default.
- **results.** One transcript per scenario, model key, and `created` time. A run inserts that document. It does not replace an older result for the same model. Each document stores `key`, `created`, `finished_ms`, `inference` (the settings actually used, including the context length), `questions`, `scenario_settings`, and `scenario_version` (`scenario` plus that version's `created`) when the scenario document has a date. The `model` snapshot has at least `key`, `display_name`, `context_length`, and `inference`. The transcript document is written last in a unit. `update` skips a model when the newest result is the same snapshot. A stored scenario version must match, and so must the inference settings. A result with no scenario version, including an imported transcript, stays in place unless its questions, system prompt, or stored inference settings differ. `refresh` runs again and inserts another dated result. A changed model, inference settings, or scenario version is a different snapshot. `deleted_at` is set when the scenario is marked for deletion.
- **stats.** A scenario document uses `scope` `"scenario"`. The root document uses `scope` `"root"` and `scenario` null. The unique key adds `run_time`. Model stat rows stay inside `models`. A later run updates the newest copy. `deleted_at` is set on the scenario-scoped documents when that scenario is marked for deletion. The shared root document is kept. Purge removes the scenario id from its model rows and drops a row whose scenario list becomes empty.
- **scores.** The score table. The unique key is `scenario` plus `created`. Model rows stay inside `models`. A finished batch inserts a new dated copy. This document is written last in a batch. When the batch also writes an evaluation, the score document stores the same `results` links. New documents store `provider` next to the model id. Older documents are left unchanged. `deleted_at` is set when the scenario is marked for deletion.
- **evaluations.** One evaluation conversation per scenario, model, and `updated` time. A finished batch inserts a new document. `results` is a list of `{ scenario, key, created }` pointing at the result snapshots that were scored. The write is refused when that list is missing or a listed model has no result. Imported conversations may have no `results` list. A later service write does not replace them. New documents store `provider` next to the model id. Older documents are left unchanged. `deleted_at` is set when the scenario is marked for deletion.
- **jobs.** One document per `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, or `pnpm import-data` run, including a dry run. `_id` is the run id. The fields include `type`, `state`, `scenario`, `dry_run`, `pid`, `progress`, and `cancelReason`. `scenario` is set when the run names one scenario. It stays null when the run covers every scenario or more than one. `pid` is the process that started the run. `GET /api/jobs/current` uses a stored `running` job only when that process is still alive. A document with no `pid` does not count. `progress` is the latest model, scenario, unit, and label. It is replaced in place.
- **events.** One kept console line. Live progress is not written here. The fields are `jobId`, `time`, `level`, `source`, `kind`, `summary`, `body`, `stack`, and `dismissed`. Clear marks `dismissed` and leaves the row. Console reads skip dismissed rows. How this app uses the collection is in [console-and-events.md](console-and-events.md).
- **notifications.** One short completion or failure for a whole `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, or `pnpm evaluate` command. A dry run does not write a row. The fields are `created`, `level` (`info`, `success`, `warn`, or `error`), `title`, optional `body`, optional `source`, and `seen`. The user can delete one row or all of them. Rows are not dismissed in place.
- **meta.** The catalog helper, the catalog marker, the hardware snapshot, the last models refresh, and purged scenario paths. `name` is unique. Those documents are named `scenarios_helper`, `scenario_catalog`, `hardware`, `app_info`, and `purged_scenarios`. `app_info.last_models_refresh` is the ISO time of the last successful models save. A dry run does not write it. `purged_scenarios.ids` lists scenario paths removed by purge. `pnpm scenarios` does not insert those paths again. The question files stay on disk. `scenario_catalog` records that `pnpm scenarios` saved the catalog. Benchmark and evaluate read the scenario documents marked `catalog: true`. A missing marker does not hide those documents.
- **settings.** One document named `app`. It stores appearance, language, the console options, the evaluation provider and limits, one model and encrypted API key per cloud provider, the LM Studio address, token, evaluation model, and summary model, the benchmark numbers, and `deletion.retentionDays` (seeded at 365). `pnpm import-data` does not read or write this collection. The public snapshot omits the secrets.

Readers choose the newest parsed date. The order is `created`, then `last_run`, then `run_time`, then `finished_ms`, then `updated`. A UUID `_id` has no timestamp. A copy with none of those dates sorts as the oldest. There is no separate version field. Older copies stay in the collections. `backend/db/history.ts` lists them: `listScenarioVersions`, `listResults`, and `listEvaluations`. A model-key filter on evaluations matches the `results.key` link.

## Import

`backend/services/import/run.ts` reads `scenarios/`, `results/`, and `archive/` and inserts dated copies. The shell is `backend/shell/import.ts`.

```bash
pnpm import-data
pnpm import-data --dry-run
```

`pnpm import` is pnpm's lockfile command, so the package script is `import-data`. The UI calls `importLibrary`. It does not call the shell.

JSON is the source. Markdown is used when the matching JSON is missing or incomplete. A date stored in the file is kept. A file with no date uses the file modification time. An evaluation is matched to a result when the scenario, local model key, and local calendar day (`YYYY-MM-DD`) are the same. Full timestamps are not compared. A run inserts a document only when that identity is not already stored, so documents already in the database stay as they are. The files stay on disk.

## Current status

- MongoDB is the source of truth for the Node commands. A missing document is missing.
- `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` write these collections. Services call the storage interface in `backend/db/store.ts`.
- The file implementations remain in `backend/services/storage/` for the scenario scan and for the import. `pnpm scenarios` still reads question files from `scenarios/`. A changed definition inserts a new scenario document. Result, evaluation, and stats reads come from MongoDB.
- Judge instructions stay in `documentation/instructions.md`.
- Question files stay in `scenarios/`. `results/` and `archive/` stay on disk. Their records were imported as dated versions and did not replace documents already in the database.
- Markdown is rendered from the stored records.
- The shell still prints the in-memory log. Job documents are the stored status.
