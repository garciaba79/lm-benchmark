# LM Benchmark

Briefing for a cloud model that needs to understand this project without opening the repository. The human manual is `documentation/get-started.md`. Cloud ranking setup is `documentation/evaluation.md`. Collection shapes are in `documentation/mongodb.md`. This file is the single project description to paste into a chat.

## What it is

LM Benchmark tests local models in LM Studio by asking them a series of questions across topics and categories. It saves each model's answers and the speed numbers, and can send those answers to a cloud model to evaluate, rank, and score them.

The app is TypeScript. A shell in `backend/shell/` starts a workflow. The service under `backend/services/` does the work and writes MongoDB. MongoDB is the source of truth. A missing document is missing. Question files stay on disk under `scenarios/`. `pnpm scenarios` reads those files when it refreshes the catalog.

LM Studio's address is saved in Settings. A new settings document uses `http://localhost:1234`. The same address and optional token are used by benchmarks, summaries, and LM Studio evaluation.

## Shells

The app has two `package.json` files. The root package, `lm-benchmark`, covers the backend and the project: the shells, `pnpm api`, lint, format, and the backend typecheck. The `frontend` package covers the React app: `pnpm dev`, `pnpm build`, and `pnpm preview`. Run a root command from the repository root. Run a frontend command from `frontend/`, or as `pnpm --dir frontend <script>` from the root. `pnpm-workspace.yaml` includes `frontend`, so one `pnpm install` at the root installs both.

Each shell script is `tsx --env-file=.env` on one shell file. The shell parses arguments, calls `run(options)`, and prints the log. Modern pnpm forwards arguments directly. Do not put a `--` before the flags. Quote a scenario id that contains spaces.

| Command | What it does | Options |
| --- | --- | --- |
| `pnpm models` | Reads `GET /api/v1/models` and stores the installed LLMs (`type` `llm` only), including `publisher`, sorted by parameter size, then name, then file size. Listed models are active. Models that leave LM Studio stay stored and are marked inactive. Nothing is deleted. A successful save records `last_models_refresh`. | `--dry-run` |
| `pnpm scenarios` | Scans `scenarios/` for folders that contain `test.json`. Updates the scenario catalog. Keeps the mode already stored. A new scenario gets `update`. | `--dry-run` |
| `pnpm benchmark` | Loads one active model at a time, asks that scenario's questions in order, and stores that model's transcript and stats. | `--dry-run`, `--scenario <id>`, `--force-mode none\|update\|refresh` |
| `pnpm evaluate` | Sends stored transcripts to the evaluation provider saved in Settings and stores a ranking. | `--dry-run`, `--scenario <id>`, `--force`, `--batch-size <n>` |
| `pnpm import-data` | Inserts dated copies from `scenarios/`, `results/`, and `archive/`. Does not replace documents already stored. | `--dry-run` |
| `pnpm api` | Serves settings, the stored model list, the scenario list, the console event stream, and job start and cancel on `127.0.0.1:8787`. The settings snapshot does not include keys. `GET /api/settings/models` calls the selected provider. `GET /api/models`, `GET /api/scenarios`, and `GET /api/benchmark/catalog` read MongoDB and do not call LM Studio. `GET` and `PUT /api/scenarios/:id` read and save one scenario. `GET /api/scenarios/inference-options` reads LM Studio when it is running and does not load a model. | none |

`pnpm import` is pnpm's lockfile command and does not run the import.

An unknown option exits 1. `--scenario` and `--batch-size` need a value. `--batch-size` is a whole number of at least 1. `--force-mode` is `none`, `update`, or `refresh`. A missing scenario id exits 1.

```bash
pnpm models --dry-run
pnpm scenarios --dry-run
pnpm benchmark --dry-run --scenario "bug/cam parsing"
pnpm evaluate --scenario "function/fetch weather"
pnpm import-data --dry-run
```

The Benchmark page uses the same service. The run reads scenario documents marked as catalog rows. A missing `scenario_catalog` meta document does not hide them. `POST /api/jobs` with `type` `benchmark` accepts `dryRun`, `forceMode`, one `scenario` id or a `scenarios` array, and a `models` array of active model keys. Leave `scenarios` or `models` out to run every active scenario or every active model. An empty array is rejected. Sending both `scenario` and `scenarios` is rejected. A missing id fails the job. One named scenario is stored on the job. Several scenarios leave `scenario` null. `GET /api/benchmark/catalog` reads the current scenarios that are not marked for deletion and the active models. It does not call LM Studio. Each scenario row says whether the current copy has a result and gives the time of the newest matching result.

`--dry-run` prints the plan. Models and scenarios do not call LM Studio and do not write records. Benchmark does not load models and does not write transcripts. Evaluate does not call the cloud API and does not write scores. Benchmark and evaluate still record a job document. Import writes nothing.

Ctrl-C on `pnpm benchmark` or `pnpm evaluate` finishes the current unit, unloads a loaded model, and exits 130. A unit is one model on one scenario, or one evaluation batch. A second process for the same command exits while one is running. A chat reply that is missing or not text fails that benchmark unit. An empty string from the model is still a successful turn. A failed unit leaves the previous documents in place.

`pnpm models:test`, `pnpm scenarios:test`, `pnpm benchmark:test`, and `pnpm evaluate:test` load `.env.test` instead of `.env`.

## Folders

```
backend/
  shell/          one file per command: models, scenarios, benchmark, evaluate, import, server
  services/       one folder per workflow, each exposing run(options)
  db/             MongoDB connection, collections, and storage
  routes/         thin Hono handlers for settings, the console stream, and jobs

frontend/         Vite React app. Its package.json has dev, build, and preview.
shared/types/     collection types imported by the backend and the frontend

scenarios/        question files. The catalog is copied into MongoDB.
results/          older file results. pnpm import-data can copy them in.
archive/          older archived file results. The import can copy them in.
documentation/    these documents
meta/             lock files for benchmark and evaluate
```

A scenario is any folder under `scenarios/` that contains `test.json`. The id is the relative path with forward slashes, such as `function/fetch weather`.

```
scenarios/
  system.md                   lowest-precedence system prompt
  inference.json              lowest-precedence inference settings
  <group>/<scenario>/
    test.json                 name, description, optional system_prompt false, optional system string
    question1.md              question2.md, ... with no gaps
    system.md                 highest-precedence system prompt
    inference.json            highest-precedence inference settings
```

Question files must be numbered `question1.md`, `question2.md`, and so on. The loader stops at the first missing number.

## Modes

The mode is a field on the scenario document. `pnpm scenarios` keeps the mode already stored. A missing mode uses `defaultMode`, which is `update`. `pnpm benchmark --force-mode` overrides every scenario for that run.

| Mode | Behavior |
| --- | --- |
| `none` | Skip the scenario. |
| `update` | Run an active model when the newest result is a different snapshot. The same model, inference settings, and scenario version are left as they are. |
| `refresh` | Run every active model again and insert another dated result. |

A scenario is complete when every active model has a stored result for the current scenario version. A result counts when `scenario_version.created` matches that version. An imported result with no scenario version counts when its questions, system prompt, and inference match that version. Status is `none`, `partial`, or `complete`.

A scenario marked for deletion is skipped by `pnpm benchmark` and by a full `pnpm evaluate`. `deleted_at` records the time on the scenario and on its results, evaluations, scores, and scenario stats. Reads that serve the app skip those documents. `pnpm scenarios` keeps that mark when it writes a new copy. The question files stay on disk. Purge removes the marked documents after the retention period saved in Settings, seeded at 365 days, drops the scenario from the shared root stats, removes an inactive model that nothing else still references, and remembers the path so the next catalog refresh does not insert it again.

## What one successful test stores

A benchmark run inserts a new result. It does not replace an older result for that model. The document stores the model key, the run time, a model snapshot (display name, context length, and the inference settings that were used), the questions, the scenario settings, and `scenario_version` when that scenario copy has a date. The transcript messages are user and assistant turns. `system_prompt` is a field on the document. It is not a message. The chat request sent to LM Studio still includes the system prompt as a system message.

The same run updates scenario stats and root stats, then can ask the helper model for a short summary. The helper text is stored in MongoDB. If the helper fails, nothing is written in its place. One job document records the run.

`used_ram: true` means system RAM rose by at least `ramSpillThresholdPercent` of `installedRamGb` (25 percent of 32 GB) while that model ran.

## System prompt and inference

Lookup order, highest first: the scenario folder, then each parent group folder, then `scenarios/`. The nearest `inference.json` replaces the ones above it. Fields are not merged.

`test.json` can set `"system_prompt": false`, which skips the prompt, or an inline `"system"` string, which wins. Otherwise a `system` string in the winning `inference.json` is used, then `system.md`.

`useCustomInfer` defaults to true. The chat request then forwards `temperature`, `top_p`, `top_k`, `repeat_penalty`, and `reasoning_effort` when they are set. The load request forwards `context_length` when it is set. When `useCustomInfer` is false, LM Studio's own defaults are used.

A change to the questions, test, system prompt, or inference inserts a new dated scenario document. That copy keeps the helper summary and `deleted_at`. It starts with status `none`, no last run, and does not keep historic models, the evaluation section, or the results placeholder. The newest date is the current copy. The models collection is not versioned.

The scenario edit page saves that current copy. It updates the copy in place when no live result records `scenario_version.created` for it, and inserts the next dated copy when one does. The new copy starts with no run of its own. The editor shows each LM Studio default. A refresh control resets one value when it differs from that default. A result with no scenario version does not freeze the copy. If the scenario folder already exists, the save writes that folder's `test.json`, question files, `system.md`, and `inference.json`, and does not rewrite a parent folder. `GET /api/scenarios/:id` reads the current copy. `PUT /api/scenarios/:id` saves it. `GET /api/scenarios/inference-options` reads the loaded LM Studio model when LM Studio is running. It does not load a model. The scenario list still does not call LM Studio.

## Context length

The benchmark posts to `/api/v1/models/load` with `echo_load_config: true` and reads `load_config.context_length`. The number stored as `context_length` is chosen in this order:

1. The context LM Studio echoed from the load.
2. `context_length` in the winning `inference.json`.
3. The default context length saved in Settings, seeded at 16384.

The percent on a stats line is the tokens from that reply divided by this context length. It is how full the window is after the reply. It is not a quality score.

The benchmark unloads every loaded LM Studio instance before the first test model, and again when the context length changes and after the model finishes.

## Parameter size

`pnpm models` uses LM Studio's `params_string` when it parses as a number of billions, such as `7B` or `230M`. When that field is missing, it reads the model key. A normal token such as `7b` or `230m` works. Names that glue the size on as `e4b` or `e2b` are read as 4 and 2 billion. The list is sorted by that size, then display name, then file size. The same response stores `publisher`. A model stays blank until the next successful refresh that lists it.

## Evaluation

`pnpm evaluate` scores models that already have a stored transcript. The provider and model are saved in Settings. A new document selects `grok_api` and leaves the model empty until a list is fetched. Providers are `grok_api`, `openai`, `gemini`, `anthropic`, and `lm_studio`.

| Provider | Endpoint |
| --- | --- |
| `grok_api` | `https://api.x.ai/v1` |
| `openai` | `https://api.openai.com/v1` |
| `gemini` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `anthropic` | `https://api.anthropic.com/v1/messages` |
| `lm_studio` | The LM Studio address saved in Settings |

There is no fallback from one provider's key to another. Keys are entered in Settings and stored encrypted. The timeout is seeded at 600 seconds and the batch size at 5. Anthropic requires `max_tokens`, seeded at 8192. The OpenAI-compatible providers do not send a max-token cap. `grok_api` and `openai` send the score JSON schema. `gemini`, `anthropic`, and `lm_studio` do not. LM Studio evaluation unloads every loaded instance, loads the chosen model, chats, and unloads again when the run finishes, fails, or is cancelled.

The judge returns one JSON object: `summary`, `takeaways`, `practical`, `notes`, and `models`. Each model record has `key`, `avg_tps`, `correctness`, `quality`, `task_understanding`, `instruction_following`, `usefulness`, `faithfulness`, `pros`, `cons`, and `notes`. `key` and `avg_tps` are then taken from the stored transcript. Instructions for the judge live in `documentation/instructions.md`.

A model counts as scored when the newest score links that model's newest result as `{ scenario, key, created }`. The next run sends the keys that are not linked. A new scenario version is not linked by the previous score, so the next run scores it. An imported score with no `results` list still covers an imported result that has no scenario version. `--force` starts a new score table and writes it only after the first new batch succeeds. An evaluation is stored only when it points at the result snapshots that were scored.

## Console

The React app has a console along the bottom. It only displays what it is given. A workflow started from a view runs in the API process and publishes events on `GET /api/events/stream` (server-sent events). The shell still prints its own log. Each printed line is also a kept event in the `events` collection, so the open console picks it up on the stream's catch-up poll. Progress ticks are live only and are not stored. The pure panel is `documentation/console.md`. The feed is `documentation/event-system.md`. How this app hosts them is `documentation/console-and-events.md`.

The console component is presentational. The app passes messages, status, and options. Settings stores the console theme, height, and the other display options. Clear marks kept rows as dismissed and removes the browser cache of those lines. The rows and the job documents stay.

A second list in the same panel holds short completion and failure notifications. The log and that list are never mixed. A real `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, or `pnpm evaluate` writes one row when the whole command finishes, is interrupted, or fails. A dry run does not. The rows stay until the user deletes them. An unseen count sits next to the Console label and clears when that list is opened.

`POST /api/jobs` starts `models`, `scenarios`, `benchmark`, `evaluate`, or `import` in the API process. A benchmark body can include `scenarios`, `models`, and `forceMode`. A second start of the same type in that process returns that job. Any other live workflow, including one started from a shell whose process is still alive, returns 409. `POST /api/jobs/cancel` cancels a job running in that process. While a workflow is live, scenario saves, deletes, restores, purges, and changes to LM Studio, evaluation, summary, benchmark, and deletion settings are refused. Appearance, language, and the console stay available. The Benchmark page disables Run benchmark and Dry run while a workflow is live.

## Usual workflow

1. Start MongoDB and create the indexes. See `documentation/mongodb-setup.md`.
2. Start the LM Studio server.
3. `pnpm models`.
4. Add a scenario folder with `test.json` and `question1.md`.
5. `pnpm scenarios`.
6. `pnpm benchmark`.
7. `pnpm evaluate` when you want a ranking. Set the provider and key in Settings first.
8. `pnpm import-data` when you want the older file tree copied into the database. It does not replace documents already stored.

## Other documents

- `README.md` — short human introduction
- `LICENSE` — MIT
- `documentation/get-started.md` — settings, shells, and question folders
- `documentation/evaluation.md` — how to run the judge
- `documentation/workflow.md` — the same process done by hand
- `documentation/instructions.md` — the scoring instructions sent to the judge
- `documentation/mongodb.md` — collections and document shapes
- `documentation/console.md` — pure console component, message and notification shapes, options, and folding rules
- `documentation/event-system.md` — generic event feed: publish, keep versus live, Server-Sent Events, optional persistence
- `documentation/console-and-events.md` — how this app hosts the console, stores events, and wires the feed
- `CHANGELOG.md` — dated history of behavior changes

Do not treat `results/` or `scenarios/` markdown as the specification. Those files are test content and older output. The shells and `documentation/mongodb.md` describe what is stored.
