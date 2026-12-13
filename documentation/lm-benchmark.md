# LM Benchmark

Briefing for a cloud model that needs to understand this project without opening the repository. The human manual is `documentation/get-started.md`. Cloud ranking setup is `documentation/evaluation.md`. Collection shapes are in `documentation/mongodb.md`. Data rules are in `documentation/data-and-behavior.md`. This file is the single project description to paste into a chat.

## What it is

LM Benchmark tests local models in LM Studio by asking them a series of questions across topics and categories. It saves each model's answers and the speed numbers, and can send those answers to a cloud model to evaluate, rank, and score them.

The app is TypeScript. A shell in `backend/shell/` starts a workflow. The service under `backend/services/` does the work and writes MongoDB. MongoDB is the source of truth. A missing document is missing. The scenario document holds the questions, name, description, system prompt, and context size. Question files on disk are only used by the one-time import.

LM Studio's address is saved in Settings. A new settings document uses `http://localhost:1234`. The same address and optional token are used by benchmarks and LM Studio evaluation.

## Shells

The app has two `package.json` files. The root package, `lm-benchmark`, covers the backend and the project: the shells, `pnpm api`, lint, format, and the backend typecheck. The `frontend` package covers the React app: `pnpm dev`, `pnpm build`, and `pnpm preview`. Run a root command from the repository root. Run a frontend command from `frontend/`, or as `pnpm --dir frontend <script>` from the root. `pnpm-workspace.yaml` includes `frontend`, so one `pnpm install` at the root installs both.

Each shell script is `tsx --env-file=.env` on one shell file. The shell parses arguments, calls `run(options)`, and prints the log. Modern pnpm forwards arguments directly. Do not put a `--` before the flags. Quote a scenario id that contains spaces.

| Command | What it does | Options |
| --- | --- | --- |
| `pnpm models` | Reads `GET /api/v1/models` and stores the installed LLMs (`type` `llm` only), including `publisher`, sorted by parameter size, then name, then file size. Listed models are active. Models that leave LM Studio stay stored and are marked inactive. Nothing is deleted. A successful save records `last_models_refresh`. | `--dry-run` |
| `pnpm scenarios` | Scans `scenarios/` for folders that contain `test.json`. Updates the single live scenario document for each id. | `--dry-run` |
| `pnpm benchmark` | Loads one active model at a time, asks that scenario's questions in order, and replaces the result for each selected scenario + model pair. | `--dry-run`, `--scenario <id>` |
| `pnpm evaluate` | Sends stored transcripts to the evaluation provider saved in Settings. Incremental by default. | `--dry-run`, `--scenario <id>`, `--force`, `--batch-size <n>` |
| `pnpm import-data` | Inserts copies from `scenarios/`, `results/`, and `archive/`. Does not replace documents already stored. | `--dry-run` |
| `pnpm api` | Serves settings, the stored model list, the scenario list, the console event stream, and job start and cancel on `127.0.0.1:8787`. The settings snapshot does not include keys. | none |

`pnpm import` is pnpm's lockfile command and does not run the import.

An unknown option exits 1. `--scenario` and `--batch-size` need a value. `--batch-size` is a whole number of at least 1. A missing scenario id exits 1.

The Benchmark page uses the same service. `POST /api/jobs` with `type` `benchmark` accepts `dryRun`, a `scenarios` array, and a `models` array of active model keys. Leave either out to run every non-deleted scenario or every active model. An empty array is rejected. A missing id fails the job. `GET /api/benchmark/catalog` reads the current scenarios that are not marked for deletion and the active models. It does not call LM Studio. Each scenario row says whether it has a result and gives the time of the newest result.

`--dry-run` prints the plan. Models and scenarios do not call LM Studio and do not write records. Benchmark does not load models and does not write transcripts. Evaluate does not call the cloud API and does not write scores. Benchmark and evaluate still record a job document. Import writes nothing.

Ctrl-C on `pnpm benchmark` or `pnpm evaluate` finishes the current unit, unloads a loaded model, and exits 130. A unit is one model on one scenario, or one evaluation batch. A second process for the same command exits while one is running. A chat reply that is missing or not text fails that benchmark unit. An empty string from the model is still a successful turn. A failed unit leaves the previous documents in place.

## Folders

```
backend/
  shell/          one file per command: models, scenarios, benchmark, evaluate, import, server
  services/       one folder per workflow, each exposing run(options)
  db/             MongoDB connection, collections, and storage
  routes/         thin Hono handlers for settings, the console stream, and jobs

frontend/         Vite React app. Its package.json has dev, build, and preview.
shared/types/     collection types imported by the backend and the frontend

scenarios/        older file scenarios. pnpm import-data can copy them in.
results/          older file results. pnpm import-data can copy them in.
archive/          older archived file results. The import can copy them in.
documentation/    these documents
meta/             lock files for benchmark and evaluate
```

A scenario is any folder under `scenarios/` that contains `test.json`. The id is the relative path with forward slashes, such as `function/fetch weather`.

## Modes

Modes exist only in the UI as filters. They are not stored on documents.

| Mode | Behavior |
| --- | --- |
| All | Run every active model on the chosen scenarios. |
| Selection | Run exactly the checked pairs. |
| Modified | Run only pairs whose inference override differs from the last result. |
| Missing | Run only pairs that have no result. |

The service receives the resolved lists of scenario ids and model keys and replaces the matching results.

A scenario marked for deletion is skipped by benchmark and evaluate. `deleted_at` records the time on the scenario. Results and evaluations for a deleted scenario are hard-deleted immediately. Reads that serve the app skip soft-deleted scenarios. Purge removes the marked scenarios after the retention period saved in Settings, seeded at 365 days, drops the scenario from the shared root stats, and removes an inactive model that nothing else still references.

## What one successful test stores

A result document for a scenario + model pair stores the model snapshot, the exact inference settings used, the questions, the system prompt, the transcript, and the metrics (tokens per second, total time, prompt and completion tokens, context length, time to first token when available, peak RAM, RAM spill). Re-running the pair replaces the document.

An evaluation stores the list of result keys it scored, the scores, ranks, and the judge conversation. It is incremental by default.

## Inference

Inference overrides are stored per scenario + model in their own collection. The scenario document holds only a context-size override that applies to every model for that scenario unless a per-model override sets a different context length. The result always records the exact settings that were used.

See `documentation/data-and-behavior.md` for the full rules.
