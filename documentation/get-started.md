# Usage

How to run the shells, how the question folders are laid out, and where the runs are stored. The project introduction is the root [README](../README.md).

## Setup

- Node.js and pnpm 12.25.1. The root `package.json` sets `"packageManager": "pnpm@12.25.1"`.
- MongoDB. Start it and create the indexes with [mongodb-setup.md](mongodb-setup.md).
- LM Studio, with the local server running. The default address is `http://localhost:1234`.
- A cloud API key when you want scores.

From the repository root:

```bash
pnpm install
```

Copy `.env.example` to `.env`. The package scripts load that file. It holds the MongoDB connection. Cloud API keys, the LM Studio address, the evaluation provider, and benchmark numbers are saved on the Settings page. Paths, prompts, and shell flags stay in `backend/services/config.ts`.

`pnpm-workspace.yaml` includes the `frontend` package and allows the `esbuild` install script, which `tsx` needs. pnpm 12 skips dependency install scripts unless they are allowed. `pnpm install` from the repository root installs both packages.

## Packages

The app has two `package.json` files. Each one owns its own commands.

| Package | File | What its commands cover |
| --- | --- | --- |
| `lm-benchmark` | `package.json` | The backend and the project. Shells, the API, lint, format, and the backend typecheck. |
| `frontend` | `frontend/package.json` | The React app. The dev server, the production build, and the preview server. |

Run a root command from the repository root. Run a frontend command from `frontend/`, or from the root as `pnpm --dir frontend <script>`.

Root commands:

| Command | What it does |
| --- | --- |
| `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, `pnpm import-data`, `pnpm api` | The shells. Details are in the next section. |
| `pnpm models:test`, `pnpm scenarios:test`, `pnpm benchmark:test`, `pnpm evaluate:test` | The same shells with `.env.test`. |
| `pnpm lint`, `pnpm lint:fix`, `pnpm format` | Biome. The check covers `backend/`, `frontend/`, `shared/`, and `tests/`. |
| `pnpm typecheck` | Typecheck `backend/` and `shared/`. |
| `pnpm test`, `pnpm test:backend`, `pnpm test:frontend` | Placeholders. There are no tests yet. |

Frontend commands, from `frontend/`:

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the Vite dev server. It proxies `/api` to the API. |
| `pnpm build` | Typecheck the frontend and build it. |
| `pnpm preview` | Serve the production build. |

## Shells

The shells live in `backend/shell/`. A shell reads the command line, calls the matching service `run(options)`, and prints that service's log. The service writes MongoDB. These commands are scripts in the root `package.json`. Run them from the repository root.

Modern pnpm forwards arguments directly. Do not put a `--` before the flags. A bare `--` is handed to `tsx`, which exits with `Unknown option: --` before `.env` is applied. Quote a scenario id that contains spaces.

| Command | Shell | What it does | Options |
| --- | --- | --- | --- |
| `pnpm models` | `backend/shell/models.ts` | Reads `GET /api/v1/models` and stores the installed LLMs (`type` `llm` only), including `publisher`, sorted by parameter size, then name, then file size. Models LM Studio lists are active. Models that are no longer listed stay stored and are marked inactive. Nothing is deleted. A successful save records `last_models_refresh`. | `--dry-run` |
| `pnpm scenarios` | `backend/shell/scenarios.ts` | Reads the question folders and updates the scenario catalog. Keeps each scenario's mode. A new scenario starts as `update`. | `--dry-run` |
| `pnpm benchmark` | `backend/shell/benchmark.ts` | Loads one active model at a time, asks that scenario's questions, and stores the transcript and stats. | `--dry-run`, `--scenario <id>`, `--force-mode <mode>` |
| `pnpm evaluate` | `backend/shell/evaluate.ts` | Sends stored transcripts to the evaluation provider saved in Settings and stores the scores. Details are in [evaluation.md](evaluation.md). | `--dry-run`, `--scenario <id>`, `--force`, `--batch-size <n>` |
| `pnpm import-data` | `backend/shell/import.ts` | Inserts dated copies from `scenarios/`, `results/`, and `archive/`. Leaves documents that are already stored. | `--dry-run` |
| `pnpm api` | `backend/shell/server.ts` | Serves settings, the stored model list, the scenario list, the console event stream, and job start and cancel on `127.0.0.1:8787`. The settings snapshot does not include keys. `GET /api/settings/models` calls the selected provider. `GET /api/models` and `GET /api/scenarios` read MongoDB and do not call LM Studio. `GET` and `PUT /api/scenarios/:id` read and save one scenario. `GET /api/scenarios/inference-options` reads LM Studio when it is running and does not load a model. | none |

`pnpm import` is pnpm's lockfile command. It does not run the import.

An unknown option exits 1. `--scenario` and `--batch-size` need a value. `--batch-size` must be a whole number of at least 1. `--force-mode` must be `none`, `update`, or `refresh`. A scenario id that is missing exits 1.

```bash
pnpm models --dry-run
pnpm scenarios --dry-run
pnpm benchmark --dry-run --scenario "bug/cam parsing"
pnpm benchmark --force-mode refresh
pnpm evaluate --scenario "function/fetch weather"
pnpm evaluate --dry-run --batch-size 3
pnpm import-data --dry-run
```

`pnpm models:test`, `pnpm scenarios:test`, `pnpm benchmark:test`, and `pnpm evaluate:test` run the same shells with `.env.test` instead of `.env`.

## Settings page

The React settings page is `/settings`. Appearance, language, the console, LM Studio, the evaluation provider, and the benchmark numbers are stored in the settings document. The page edits that document. It does not show key values. MongoDB's address stays in the environment.

The console is the panel along the bottom. It starts closed. Its theme and height are separate from the app theme. Kept lines are stored in `events`. Live progress is pushed on `GET /api/events/stream` and is not stored. The browser keeps its own cache of the lines on screen. Clear marks the matching database rows and deletes those lines from the cache. The panel is [console.md](console.md). The feed is [event-system.md](event-system.md). How this app wires them is [console-and-events.md](console-and-events.md).

`pnpm api` is a root command. Leave it running. In a second terminal, start the frontend package's dev server:

```bash
pnpm api
```

```bash
pnpm --dir frontend dev
```

The Vite dev server proxies `/api` to `http://127.0.0.1:8787`. That port is `apiPort` in `backend/services/config.ts`.

## First run

1. Start MongoDB and create the indexes. See [mongodb-setup.md](mongodb-setup.md).
2. Start the LM Studio server.
3. Run `pnpm models`.
4. Run `pnpm scenarios`.
5. Run `pnpm benchmark`.
6. Rank the finished runs with `pnpm evaluate`.

## Dry run

`--dry-run` prints the plan.

- `pnpm models` and `pnpm scenarios` do not call LM Studio and do not write records.
- `pnpm benchmark` does not load models and does not write transcripts or stats.
- `pnpm evaluate` does not call the cloud API and does not write scores. A missing API key is a warning.
- `pnpm benchmark` and `pnpm evaluate` still record a job document.
- `pnpm import-data` writes nothing.

`dryRun` and `evalDryRun` in `backend/services/config.ts` default to false, so a dry run happens when you pass `--dry-run` or when that setting is true.

## Stopping a run

Ctrl-C on `pnpm benchmark` or `pnpm evaluate` finishes the current unit, unloads a loaded model, and exits 130. A unit is one model on one scenario, or one evaluation batch. Finished units stay stored. Helper summaries and the scenario-status refresh are skipped after a cancel.

A second `pnpm benchmark` or `pnpm evaluate` exits while that command is already running. The lock files are `meta/benchmark.lock` and `meta/evaluate.lock`. A lock left by a dead process is reclaimed.

The app treats a live workflow as busy. Scenario edits, deletes, and the settings a run reads stay locked until it finishes. Appearance, language, and the console do not. The busy job is the one in the API process, or a stored job whose state is `running` and whose process is still alive. A stored job with no process id does not lock the app.

## Modes

The mode is a field on the scenario document. `pnpm scenarios` keeps the mode already stored. A new scenario gets `update`, from `defaultMode` in `backend/services/config.ts`.

| Mode | Behavior |
| --- | --- |
| `none` | Skip the scenario. |
| `update` | Run an active model when the newest result is a different snapshot. The same model, inference settings, and scenario version are left as they are. |
| `refresh` | Run every active model again and insert another dated result. |

`pnpm benchmark --force-mode` overrides every scenario for that run. The stored mode stays as it is. `forceMode` in `backend/services/config.ts` does the same when it is set.

The Benchmark page calls the same service through `POST /api/jobs`. It can send `scenarios` and `models`. An omitted list runs every active scenario or every active model. An empty list is rejected. A missing id fails the job. The page sends `forceMode` `update` or `refresh` for the whole run. It does not call the shell. The shell flags are unchanged. The run reads scenario documents marked as catalog rows. A missing `scenario_catalog` meta document does not hide them.

A scenario is complete when every active model has a stored result for the current scenario version. A result counts when `scenario_version.created` matches that version. An imported result with no scenario version counts when its questions, system prompt, and inference match that version. Status is `none`, `partial`, or `complete`.

## Marked for deletion

Deleting a scenario sets `deleted_at` on every version and on its results, evaluations, scores, and scenario stats. The documents stay until purge. Delete is on the scenario detail page. The Scenarios list does not delete. The list shows only scenarios that are not marked, and it does not clear the mark. Reads that serve the app skip marked documents. `pnpm benchmark` skips a scenario whose catalog copies are all marked. A full `pnpm evaluate` does the same. Naming that scenario with `--scenario` skips it and prints the reason. `pnpm scenarios` copies `deleted_at` onto a new version, so a catalog refresh does not bring the scenario back.

Settings stores `deletion.retentionDays`, seeded at 365. Purge expired removes marked documents older than that. Purge all removes every marked document. Purge also removes that scenario from the shared root stats, and it removes an inactive model when no remaining document references its key. When a scenario path has no documents left, the path is stored on the `purged_scenarios` meta document. `pnpm scenarios` does not insert that path again. The question files stay on disk.

## Question folders

A scenario is any folder under `scenarios/` that contains `test.json`. The id is the relative path with forward slashes, such as `function/fetch weather`. Nested group folders are allowed.

Required files:

- `test.json` — name, description, optional `system_prompt` flag
- `question1.md` — first question. Add `question2.md`, `question3.md`, and so on with no gaps. The loader stops at the first missing number.

Optional files:

- `system.md` — system prompt for this folder
- `inference.json` — inference settings for this folder

`pnpm scenarios` reads these files and copies them onto the scenario document. A change to the questions, the test, the system prompt, or the inference settings inserts a new dated scenario document. The newest date is the current copy. The files stay on disk.

The Scenarios page can edit that current copy. The edit updates it in place until a live result records that copy's `created` time. The next edit then inserts a new dated copy. That copy starts with status `none`, no last run, and does not keep historic models, the evaluation section, or the results placeholder. When the folder already exists, the edit writes `test.json`, the question files, `system.md`, and `inference.json` in that folder only. A result that has no scenario version does not freeze the copy. The editor shows each LM Studio default and can reset one value, or every value, back to that default.

## System prompt and inference

The benchmark looks for `system.md` and `inference.json` in this order, highest first:

1. The scenario folder (`scenarios/function/fetch weather/system.md`)
2. Each parent group folder (`scenarios/function/system.md`)
3. The scenarios root (`scenarios/system.md`)

The nearest `inference.json` replaces the ones above it. The files are not merged field by field.

`test.json` can set `"system_prompt": false`, which skips the prompt, or an inline `"system"` string, which wins. Otherwise a `system` string in the winning `inference.json` is used, then `system.md`.

When `useCustomInfer` is true, the chat request forwards `temperature`, `top_p`, `top_k`, `repeat_penalty`, and `reasoning_effort` when they are set. The load request forwards `context_length` when it is set. When `useCustomInfer` is false, LM Studio's own defaults are used.

## Where runs are stored

MongoDB is the source of truth. A missing document is missing. Each document stores a UUID in `_id`, in addition to its business key. Collections, indexes, and document shapes are in [mongodb.md](mongodb.md). The TypeScript types for those documents are in `shared/types`.

| Command | What it stores |
| --- | --- |
| `pnpm models` | The `models` collection. The list is the current LM Studio catalog. |
| `pnpm scenarios` | Scenario documents, including the questions, the prompt, the inference settings, and the mode. The helper summary is a `meta` document. |
| `pnpm benchmark` | A new result for that model, scenario stats, root stats, and one job document. The transcript is written last in the unit. |
| `pnpm evaluate` | A new score document and a new judge conversation, after the batch succeeds. The score document is written last. One job document for the run. |
| `pnpm import-data` | Dated copies of the file tree. Documents already in the database stay as they are. |

A benchmark run stores the model snapshot, the inference settings that were used, and the scenario version. An evaluation is stored only when it points at those result snapshots. A failed load, a failed question, or a failed batch leaves the previous documents in place. A chat reply that is missing or not text fails that unit. An empty string from the model is still a successful turn.

Models that leave LM Studio stay in the database with `active: false`. A model that comes back is marked active again.

`results/` and `archive/` stay on disk. `pnpm import-data` is how those folders are copied into the database. The shells that run a test do not write those result files.

## Context length

On load, the benchmark asks LM Studio to echo the load config. The context stored on the transcript is chosen in this order:

1. `load_config.context_length` from that response
2. `context_length` in the winning `inference.json`
3. The default context length saved in Settings (seeded at 16384)

The percent on a stats line is the tokens used by that reply divided by this context length. It is how full the window is after the reply.

## Hardware

A run that is not a dry run stores a machine snapshot in the `meta` document named `hardware`. While each model is running, the service tracks system RAM. If the increase exceeds the saved spill percent of the saved installed RAM, that model's root stats are marked `used_ram: true`. A new settings document seeds the spill percent at 25, installed RAM from the machine total rounded to gigabytes (or 32 when that reading is empty), and installed VRAM at 16. The check is skipped when the RAM reading is unavailable.

Before the first test model, the benchmark unloads every model currently loaded in LM Studio. It unloads again when the context length changes and after the model finishes.

## Configuration

Paths, prompts, and the flags below live in `backend/services/config.ts`. The shells do not take a flag for these values. LM Studio, evaluation, appearance, language, and the benchmark numbers live in the settings document. Change those on the Settings page.

### Settings document

| Setting | Seed | Purpose |
| --- | --- | --- |
| LM Studio address | `http://localhost:1234` | Server used by benchmarks, summaries, and LM Studio evaluation |
| LM Studio token | empty | Optional bearer token for that server |
| Summary model | empty | Small local model for helper text. An empty value is filled from the smallest listed LLM when a summary is requested |
| Chat timeout | `900` | Seconds to wait for one local reply |
| Default context length | `16384` | Context length when LM Studio and `inference.json` do not set one |
| Installed RAM | machine total, or `32` | Used to calculate the spill threshold |
| Installed VRAM | `16` | Reference only |
| RAM spill threshold | `25` | Percent of installed RAM that sets `used_ram: true` |

### Run settings in code

| Setting | Default | Purpose |
| --- | --- | --- |
| `dryRun` | `false` | Print the plan without loading models. `--dry-run` does the same for one command. |
| `forceMode` | `null` | Override every scenario's mode. `--force-mode` does the same for one benchmark. |
| `useCustomInfer` | `true` | Send settings from the winning `inference.json` |
| `defaultMode` | `update` | Mode given to a new scenario |
| `apiPort` | `8787` | Port for `pnpm api`. Bound to `127.0.0.1`. |

Evaluation settings are in [evaluation.md](evaluation.md). A failed helper writes no placeholder.

## Adding a scenario

1. Create a folder under `scenarios/`. Spaces, dashes, and underscores are fine. Nested groups are allowed.
2. Add `test.json` and at least `question1.md`.
3. Optionally add `system.md` or `inference.json`.
4. Run `pnpm scenarios`.
5. Run `pnpm benchmark`.

## Frontend

`frontend/` is the Vite React app. Its commands are `dev`, `build`, and `preview` in `frontend/package.json`. Start the dev server with `pnpm dev` from `frontend/`.
