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
| `jobs` | One benchmark or evaluate run | `id_unique` on `id` (unique), `state_created` on `state` and `created`, `type_state_created` on `type`, `state`, and `created`, `created_desc` on `created` |
| `meta` | Catalog helper and the latest hardware snapshot | `name_unique` on `name` (unique) |

## Document shapes

- **models.** `key` is unique. The collection is not versioned. `active` is true while LM Studio lists that model. `position` keeps the active-list order. Inactive models stay in the collection. A model that appears only in `archive/` is stored with `active: false`.
- **scenarios.** Several dated copies can share one scenario id. The unique key is `scenario` plus `created`. The newest parsed date is the current copy. `category` is the folder above the scenario, and `scenario_name` is the last folder. The scenario id stays the full path. Questions, the test record, the system prompt, inference settings, the per-scenario helper summary, and `historic_models` live on the document. `catalog: true` marks a copy that belongs to the catalog.
- **results.** One transcript per scenario, model key, and `created` time. Each document stores a `model` snapshot with at least the key, display name, and the settings used for that run. The transcript for a new run is inserted for its own `created` time. The transcript document is written last in a unit.
- **stats.** A scenario document uses `scope` `"scenario"`. The root document uses `scope` `"root"` and `scenario` null. The unique key adds `run_time`. Model stat rows stay inside `models`. A later run updates the newest copy.
- **scores.** The judge table. The unique key is `scenario` plus `created`. Model rows stay inside `models`. A later batch updates the newest copy. This document is written last in a batch.
- **evaluations.** One judge conversation per scenario, judge model, and `updated` time. A later batch updates the newest copy for that judge.
- **jobs.** One document per `pnpm benchmark` or `pnpm evaluate` run, including a dry run. `id` is unique. The fields include `type`, `state`, `scenario`, and `dry_run`.
- **meta.** The catalog helper, the catalog marker, and the hardware snapshot. `name` is unique. Those documents are named `scenarios_helper`, `scenario_catalog`, and `hardware`.

Readers choose the newest parsed date. The order is `created`, then `last_run`, then `run_time`, then `finished_ms`, then `updated`, then the document id time. There is no separate version field.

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
- The file implementations remain in `backend/services/storage/` for the scenario scan and for the import. `pnpm scenarios` still reads question files from `scenarios/` and copies them onto the newest scenario document.
- Judge instructions stay in `documentation/instructions.md`.
- Question files stay in `scenarios/`. `results/` and `archive/` stay on disk. Their records were imported as dated versions and did not replace documents already in the database.
- Markdown is rendered from the stored records.
- The shell still prints the in-memory log. Job documents are the stored status.
