# MongoDB

Living description of the database. Collections and indexes come from `backend/db/setup-indexes.ts`. The connection helper is `backend/db/connection.ts`. Data rules are in `documentation/data-and-behavior.md`.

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
| `scenarios` | One document per scenario id | `scenario_unique` on `scenario` (unique), `scenario` on `scenario` |
| `results` | One transcript per scenario + model | `scenario_model_unique` on `scenario` and `key` (unique), `model_key` on `key` |
| `evaluations` | One judge conversation per scenario + judge | `scenario_judge_unique` on `scenario` and `model` (unique) |
| `inference_overrides` | One override per scenario + model | `scenario_model_unique` on `scenario` and `key` (unique) |
| `stats` | Scenario and root stat snapshots | `scope_scenario_unique` on `scope` and `scenario` |
| `scores` | Judge score table | `scenario_unique` on `scenario` |
| `jobs` | One workflow run | `state_created` on `state` and `created` |
| `events` | Console lines worth keeping | `time_id` on `time` and `_id` |
| `notifications` | One completion or failure for a real command | `created_desc` on `created` |
| `meta` | Catalog helper, hardware snapshot, last models refresh | `name_unique` on `name` (unique) |
| `settings` | One application settings document named `app` | `name_unique` on `name` (unique) |

## Document shapes

Every document stores its UUID in `_id`. A new insert assigns the UUID. Updating that same document keeps it. Replacing a result or evaluation hard-deletes the previous document and inserts a new one with a new `_id`.

- **models.** `key` is the unique business key. `active` is true while LM Studio lists that model. Inactive models stay until a purge finds no remaining references.
- **scenarios.** One document per scenario id (the category path). Holds name, description, questions, system prompt, context size override, and `deleted_at` when soft-deleted. The running app reads and writes this document. Question files on disk are only for import.
- **results.** One live document per scenario id + model key. Stores the model snapshot, the exact inference settings used, the questions, the system prompt, the transcript, and the metrics. Re-running the pair replaces the document.
- **evaluations.** One live document per scenario id + judge. Stores the list of result keys scored, the scores, ranks, and the conversation. Incremental by default. A re-evaluate-all action replaces it.
- **inference_overrides.** One document per scenario id + model key. Stores the override values. Changing or deleting an override hard-deletes the matching result and evaluation.
- **settings.** One document named `app`. Stores appearance, language, console options, evaluation provider and limits, API keys, LM Studio address, app-wide default inference values, and `deletion.retentionDays` (seeded at 365).

Readers use the business keys above. Soft-deleted scenarios are skipped by normal reads. Results and evaluations are hard-deleted; they do not use `deleted_at`.

## Import

`pnpm import-data` copies records from `scenarios/`, `results/`, and `archive/` into the collections above. It does not replace existing documents. After import the running app uses only the database.
