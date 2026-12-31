# LM Benchmark

Briefing for a cloud model that needs to understand this project without opening the repository. The human manual is `documentation/get-started.md`. Cloud ranking setup is `documentation/evaluation.md`. Collection shapes are in `documentation/mongodb.md`. Data rules are in `documentation/data-and-behavior.md`. This file is the single project description to paste into a chat.

## What it is

LM Benchmark tests local models in LM Studio by asking them a series of questions across topics and categories. It saves each model's answers and the speed numbers, and can send those answers to a cloud model to evaluate, rank, and score them.

The app is TypeScript. A shell in `backend/shell/` starts a workflow. The service under `backend/services/` does the work and writes MongoDB. MongoDB is the source of truth. A missing document is missing. The scenario document holds the questions, name, description, system prompt, and context size. `pnpm scenarios` updates that document from the question folders. Import inserts a missing id and does not replace one that is already stored. Settings stores a default system prompt. A scenario created in the app receives a copy of that prompt. Changing the default later does not change existing scenarios.

LM Studio's address is saved in Settings. A new settings document uses `http://localhost:1234`. The same address and optional token are used by benchmarks and by evaluation when the provider is LM Studio. Settings also stores a summary model. No service uses that model.

Settings stores a messenger service switch, default on, and five console timers: Health, Notifications, Job check, Job wait, and Log check. The messenger service is the UI delivery path for the event stream, the notification pull, and the health poll. While it is off, those pulls stop unless a job is already running, pages stay readable, and action buttons stay disabled. Each time it is turned off, the app stores “Messenger is not running.” and “Actions need the messenger service.” Each time it is turned back on, the app stores “Messenger is now running”. Services still write MongoDB. A shell may still run a job. Progress ticks write the job document. While the stream is open, the API pushes a status frame when that stored progress changes, so a terminal run can update the console header.

## Shells

The app has two `package.json` files. The root package, `lm-benchmark`, covers the backend and the project: the shells, `pnpm api`, lint, format, and the backend typecheck. The `frontend` package covers the React app: `pnpm dev`, `pnpm build`, and `pnpm preview`. Run a root command from the repository root. Run a frontend command from `frontend/`, or as `pnpm --dir frontend <script>` from the root. `pnpm-workspace.yaml` includes `frontend`, so one `pnpm install` at the root installs both.

Each shell script is `tsx --env-file=.env` on one shell file. The shell parses arguments, calls `run(options)`, and prints the log. Modern pnpm forwards arguments directly. Do not put a `--` before the flags. Quote a scenario id that contains spaces.

| Command | What it does | Options |
| --- | --- | --- |
| `pnpm models` | Reads `GET /api/v1/models` and stores the installed LLMs (`type` `llm` only), including `publisher`, sorted by total parameter count, then name, then file size. Listed models are active. Models that leave LM Studio stay stored and are marked inactive. A models refresh does not delete them. A successful save records `last_models_refresh`. | `--dry-run` |
| `pnpm scenarios` | Scans `data/scenarios/` for folders that contain `test.json`. Updates the single live scenario document for each id. | `--dry-run` |
| `pnpm benchmark` | Loads one active model at a time and asks that scenario's questions in order. Run fills missing results. `--update` replaces the selected pairs. | `--dry-run`, `--update`, `--scenario <id>`, `--model <key>` |
| `pnpm evaluate` | Sends stored transcripts to the evaluation model saved in Settings. Run is incremental. `--force` is Update. `--model` limits the scored models. | `--dry-run`, `--scenario <id>`, `--model <key>`, `--force`, `--batch-size <n>` |
| `pnpm import-data` | Inserts copies from `data/scenarios/` and `data/results/`. Does not replace documents already stored. An evaluation or score with no provider or model is stored as Grok `grok-4.3`. `--json` reads a benchmark export, checks the metadata first, and does not migrate documents. | `--dry-run`, `--json <path>` |
| `pnpm export-data` | Writes `benchmark.json` with schema metadata and the benchmark collections. Default folder is `data/export/`. The file omits the data key and encrypted secrets. | `--dry-run`, `--path <folder>` |
| `pnpm api` | Serves settings, pins, the stored model list, the scenario list, stored results, the console event stream, and job start and cancel on `127.0.0.1:8787`. The settings snapshot does not include keys. | none |

`pnpm import` is pnpm's lockfile command and does not run the import.

An unknown option exits 1. `--scenario`, `--model`, and `--batch-size` need a value. Repeat `--scenario` or `--model` to name more than one. `--batch-size` is a whole number of at least 1. A missing scenario id or model key exits 1.

The Benchmark page uses the same service. `POST /api/jobs` with `type` `benchmark` accepts `dryRun`, `action` (`run` or `update`), a `scenarios` array, and a `models` array of active model keys. Leave a list out, or send an empty list, to include every non-deleted scenario or every active model. `run` skips pairs that already have a result. `update` replaces every pair. A missing id fails the job. `GET /api/benchmark/catalog` reads the scenarios that are not marked for deletion and the active models. It does not call LM Studio. Each scenario row lists the model keys that have a result document, and the time of the newest result.

`--dry-run` prints the plan and writes nothing. It may call LM Studio when the command needs the live model list or the live inference values. Benchmark dry run does not load models and does not write transcripts. Evaluate dry run does not call the evaluation model and does not write scores. Benchmark and evaluate still record a job document.

Ctrl-C on `pnpm benchmark` or `pnpm evaluate` finishes the current unit, unloads a loaded model, and exits 130. A unit is one model on one scenario, or one evaluation batch. A second long-running process exits while one is running. The lock covers models refresh, scenario sync, benchmark, evaluation, and import. A chat reply that is missing or not text fails that benchmark unit. An empty string from the model is still a successful turn. A failed unit leaves the previous result, evaluation, and score table in place.

## Folders

```
backend/
  shell/          one file per command: models, scenarios, benchmark, evaluate, import, export, server
  services/       one folder per workflow, each exposing run(options)
  db/             MongoDB connection, collections, and storage
  routes/         thin Hono handlers for settings, the console stream, and jobs

frontend/         Vite React app. Its package.json has dev, build, and preview.
shared/types/     collection types imported by the backend and the frontend

data/scenarios/   question folders. pnpm scenarios and pnpm import-data can copy them in.
data/results/     older file results. pnpm import-data can copy them in.
data/export/      `pnpm export-data` writes `benchmark.json` here. Gitignored.
documentation/    these documents
meta/             lock files for benchmark and evaluate
```

A scenario folder under `data/scenarios/` that contains `test.json` is one source of a scenario. The stored id is the business key `category/name`, such as `function/fetch weather`. The page route uses the document id. The Results pair route is `/results/scenarios/{scenarioId}/models/{modelId}` and uses those document ids. The user can also add a scenario in the app. That scenario has no question folder.

## Run and Update

Benchmark and Evaluate each have two actions. They are not stored on documents. An empty selection means all eligible rows.

| Action | Benchmark | Evaluation |
| --- | --- | --- |
| Run | Fill pairs that have no result. | Score models that have a result and are not already covered. |
| Update | Replace every selected pair. | Discard the evaluation and score table for the selection, then score it again. |

A scenario marked inactive is skipped by benchmark and evaluate. `deleted_at` records the time and `active` is false. Deleting a scenario hard-deletes its results, evaluations, scores, scenario stats, inference overrides, and pins, and drops that scenario from the shared root stats. The Scenarios list can filter by category. Its pin bar, and the Models pin bar, show only pins for active rows in the current list. An inactive model or scenario cannot be pinned. A model that leaves LM Studio loses its model pin. Reads that serve the app skip inactive scenarios, except the Scenarios list and the read-only detail page. Restore clears the mark and does not bring the associated data back. Changing the category or name updates the business key and does not clear results. Changing questions, the system prompt, or context size does. The questions are fields on the scenario document. `data/scenarios/` and `data/results/` stay on disk and are not changed by a delete. Settings stores retention in whole days. `0` keeps marked scenarios until the user removes them. A positive number is the age after which the API cleanup pass removes them. That pass also removes an inactive model when nothing still references its key. It starts once, five minutes after the API process starts.

## What one successful test stores

A result document for a scenario + model pair stores the model snapshot, the inference settings that were sent, the questions, the system prompt, and the transcript. Each turn keeps its stats line (tokens per second, completion tokens, seconds, context percent). Scenario stats hold `avg_tps`, total seconds, and question times. Root stats hold peak RAM and the spill flag. Re-running the pair with Update replaces the result and clears that model's evaluation coverage. Other models stay.

An evaluation stores the conversation and the result links it covered (`scenario`, `key`, and `created`). The score table is a separate document for the same scenario and evaluation model.

## Inference

Inference overrides are stored per scenario + model. The document holds only values that differ from LM Studio. The scenario document holds only a context size. Context length uses the pair override, then the scenario context size, then the default in Settings, then the LM Studio value. The result records the settings that were sent.

The meta collection holds one schema document with schema version `1`, the app version, and the last export timestamp. Every JSON export includes that metadata. Import reads the metadata first and does not migrate documents.

A full database backup uses `mongodump` against the Compose MongoDB port. The current host port is `10020`. After Docker packaging it is `10021`. The dump does not include the data key. Copy the data key separately.

See `documentation/data-and-behavior.md` for the full rules.
