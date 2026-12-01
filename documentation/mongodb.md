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
| `models` | One model, with an active flag | `key_unique` on `key` (unique), `active` on `active` |
| `scenarios` | One scenario | `scenario_unique` on `scenario` (unique), `mode` on `mode`, `status` on `status` |
| `results` | One transcript per scenario and model | `scenario_model_unique` on `scenario` and `key` (unique), `model_key` on `key` |
| `stats` | One scenario document and one root document | `scope_scenario_unique` on `scope` and `scenario` (unique), `model_key` on `models.key` |
| `scores` | Judge score table, one document per scenario | `scenario_unique` on `scenario` (unique), `model_key` on `models.key` |
| `evaluations` | One judge conversation per scenario and judge model | `scenario_judge_unique` on `scenario` and `model` (unique) |
| `jobs` | One benchmark or evaluate run | `id_unique` on `id` (unique), `state_created` on `state` and `created`, `type_state_created` on `type`, `state`, and `created`, `created_desc` on `created` |
| `meta` | Catalog helper and the latest hardware snapshot | `name_unique` on `name` (unique) |

## Document shapes

- **models.** `key` is unique. `active` is true while LM Studio lists that model. `position` keeps the active-list order. Inactive models stay in the collection.
- **scenarios.** `scenario` is unique. `mode` and `status` are indexed. Questions, the test record, the system prompt, inference settings, the per-scenario helper summary, and `historic_models` live on this document. `catalog: true` marks the current list.
- **results.** One transcript per scenario and model key. The unique key is `scenario` plus `key`. The transcript document is written last in a unit.
- **stats.** A scenario document uses `scope` `"scenario"`. The root document uses `scope` `"root"` and `scenario` null. Model stat rows stay inside `models`.
- **scores.** The judge table, one document per scenario. Model rows stay inside `models`. This document is written last in a batch.
- **evaluations.** One judge conversation per scenario and judge model. The unique key is `scenario` plus `model`.
- **jobs.** One document per `pnpm benchmark` or `pnpm evaluate` run, including a dry run. `id` is unique. The fields include `type`, `state`, `scenario`, and `dry_run`.
- **meta.** The catalog helper, the catalog marker, and the hardware snapshot. `name` is unique. Those documents are named `scenarios_helper`, `scenario_catalog`, and `hardware`.

## Current status

- `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` write these collections. Services call the storage interface in `backend/db/store.ts`.
- The file implementations remain in `backend/services/storage/`.
- Question files stay in `scenarios/`. `results/` stays on disk. No historical data has been migrated.
- A missing database document is read from the matching file, so existing transcripts and saved modes still count.
- Markdown is rendered from the stored records.
- The shell still prints the in-memory log. Job documents are the stored status.
