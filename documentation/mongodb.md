# MongoDB

Collections and indexes are created by `backend/db/setup-indexes.ts`. The connection helper is `backend/db/connection.ts`. Data rules are in [data-and-behavior.md](data-and-behavior.md).

The index script matches the table below.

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

The index script loads `.env` from the repository root when `MONGODB_URI` is not already set. It is safe to run more than once. When a new unique index would reject existing duplicates, the older documents for that identity are deleted first and the newest is kept. Values are not copied onto a different collection.

## Collections

| Collection | Purpose | Indexes |
| --- | --- | --- |
| `models` | One model, with an active flag. Not versioned | `key_unique` on `key` (unique), `active` on `active` |
| `scenarios` | One document per scenario id | `scenario_unique` on `scenario` (unique) |
| `results` | One transcript per scenario + model | `scenario_model_unique` on `scenario` and `key` (unique), `model_key` on `key` |
| `evaluations` | One conversation per scenario + evaluation model | `scenario_model_unique` on `scenario`, `model`, and `provider` (unique) |
| `scores` | One score table per scenario + evaluation model | `scenario_model_unique` on `scenario`, `judge_model`, and `provider` (unique) |
| `inference_overrides` | Overridden inference fields for one scenario + model | `scenario_model_unique` on `scenario` and `key` (unique) |
| `pins` | One pin. At most ten per kind | `ref_unique` on `refKey` (unique), `kind` on `kind` |
| `stats` | Scenario and root stat snapshots. The newest `run_time` is current | `scope_scenario_unique` on `scope`, `scenario`, and `run_time` (unique) |
| `jobs` | One workflow run | `state_created` on `state` and `created` |
| `events` | Console lines worth keeping | `time_id` on `time` and `_id` |
| `notifications` | One completion, interruption, or failure for a real command | `created_desc` on `created` |
| `meta` | Hardware snapshot, last models refresh, schema metadata, and other small facts | `name_unique` on `name` (unique) |
| `settings` | One application settings document named `app` | `name_unique` on `name` (unique) |

## Document shapes

Every document stores its UUID in `_id`. Replacing a result, evaluation, or score removes the previous document for that identity and inserts a new one.

- **models.** `key` is the business key. `active` is true while LM Studio lists that model. An inactive model stays until the cleanup pass finds no results, score rows, evaluation links, stats rows, inference overrides, or pins for that key. A models refresh does not delete it. `params` is the parameter label. `params_number` is the total parameter count, taken from the display name and then from that label. Active markers such as A3B are not totals. Result snapshots and historic model lists store the same count.
- **scenarios.** One document per scenario id. The id is the business key `category/name`. Holds name, description, category, questions, system prompt, an optional context size, `active`, and `deleted_at` when the user marks it inactive. It does not hold general inference settings. Question files are read by `pnpm scenarios` and by import. The editor can also insert a scenario.
- **results.** One live document per scenario id + model key. Stores the model snapshot, the inference settings that were sent, the questions, the system prompt, the transcript, and each turn's stats line. `created` is the time of that run. A result link stores `scenario`, `key`, and `created`.
- **evaluations.** One live conversation per scenario id + provider + evaluation model id. Stores the messages, token usage, and the result links that are covered.
- **scores.** One live score table for the same identity. Stores the summary, takeaways, practical, notes, and the per-model score rows. `avg_tps` on a row comes from the result stats. This collection stays separate from `evaluations`.
- **inference_overrides.** Present only when the user has set a value that differs from LM Studio. `inference` holds those fields and no others.
- **pins.** `kind` is `result`, `evaluation`, `model`, or `scenario`. `ref` holds the business keys for that kind. `refKey` is the unique string built from them. `scroll` is optional. The app reads and writes this collection through `/api/pins`.
- **stats.** Unchanged. Scenario documents hold `avg_tps`, total seconds, question times, and context. Root documents hold `avg_tps`, total seconds, `peak_ram_gb`, and `used_ram`.
- **notifications.** One row when a real command finishes, is interrupted, or fails. The app also stores a row when the messenger service is turned off or on. `level` includes `running` for a process that is still going. `seen` starts false. The row stays until the user deletes it. Service warnings for the data server, MongoDB, and LM Studio stay in the browser and are not rows in this collection.
- **meta.** Named documents. The schema document is named `schema`. It stores `schema_version`, `app_version` from the root `package.json`, and `exported_at`. The document is created when it is missing. Schema version starts at `1`.
- **settings.** One document named `app`. Stores appearance, language, console options (including `heightPx`, `progressHoldSeconds`, `messenger`, and the Health, Notifications, Job check, Job wait, and Log check timers), the evaluation provider and model, API keys, the LM Studio address and token, benchmark numbers including `defaultContextLength`, the summary model, `defaultSystemPrompt`, and `deletion.retentionDays`. `0` means deleted scenarios are kept until the user removes them. There is no `console_settings` collection. The default system prompt is copied into a scenario created in the app. Changing it does not update existing scenarios.

Readers use the business keys above. Soft-deleted scenarios are skipped by normal reads. Results, evaluations, and scores are hard-deleted. They do not use `deleted_at`.

## Import

`pnpm import-data` copies records from `data/scenarios/` and `data/results/` into the collections above. It does not replace existing documents. An evaluation or score with no provider is stored as `grok_api`. A missing model is stored as `grok-4.3`. After import the running app uses the database. The folders remain on disk.

`pnpm import-data --json <path>` reads a benchmark export. The path can be the `benchmark.json` file or the folder that holds it. Import reads the metadata first, checks that the schema version is `1`, and does not migrate documents. A document already stored is left as it is.

## Export

`pnpm export-data` writes `benchmark.json` to `data/export/`, or to the folder named by `--path`. The file starts with the same schema metadata the schema document holds, then scenarios, models, results, evaluations, scores, stats, and inference overrides. The file does not include the settings document, the data key, or encrypted secrets.

A full database backup uses `mongodump`. That dump also omits the data key. Copy the data key separately. See [mongodb-setup.md](mongodb-setup.md).
