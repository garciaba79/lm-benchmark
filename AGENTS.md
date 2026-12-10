# AGENTS.md

Instructions for a coding agent in this repository. Run commands from the repo root.

The working app is the TypeScript shells and services. A shell in `backend/shell/` parses arguments and calls a service `run(options)`. The service writes MongoDB through `backend/db/`. MongoDB is the source of truth. A missing document is missing. Question files stay on disk. `pnpm scenarios` reads those files and copies them onto the newest scenario document.

`benchmark/` is the previous Python app. Do not run it, and do not document it as the workflow. The `main` branch keeps the Python documentation. `backend/services/config.ts` finds the repository root by walking up from its file until it finds `package.json` with `"name": "lm-benchmark"`.

The shells are the source of truth. When a doc and a shell disagree, follow the shell and update the doc.

`documentation/lm-benchmark.md` is a briefing for a model outside the repo. This file is how to change the code.

## Project

`pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` ask the local models in LM Studio a series of questions, save the answers and the speed numbers in MongoDB, and can send those answers to one cloud model to rank and score them. `pnpm import-data` inserts dated copies from `scenarios/`, `results/`, and `archive/` without replacing documents already stored.

The app has two `package.json` files. The root package, `lm-benchmark`, covers the backend and the project. The package in `frontend/` covers the frontend. `pnpm-workspace.yaml` includes `frontend`, so `pnpm install` from the root installs both. Run a frontend script from `frontend/`, or as `pnpm --dir frontend <script>` from the root.

`frontend/` is the Vite React app. Its scripts are `dev`, `build`, and `preview`. `backend/` holds the services, the database layer, and the shells. `shared/types` holds the MongoDB document interfaces, enums, and types used by the backend and the frontend, including the settings status. `tests/backend/` and `tests/frontend/` are empty.

## Docs

| Change | Read |
| --- | --- |
| Project introduction | `README.md` |
| Shells, options, question folders | `documentation/get-started.md` |
| MongoDB collections | `documentation/mongodb.md` |
| MongoDB setup | `documentation/mongodb-setup.md` |
| Scoring and judge settings | `documentation/evaluation.md` |
| The text the judge receives | `documentation/instructions.md` |
| Briefing for a model outside the repo | `documentation/lm-benchmark.md` |
| Running a test by hand in LM Studio | `documentation/workflow.md` |
| Pure console component | `documentation/console.md` |
| Generic event feed | `documentation/event-system.md` |
| How this app hosts the console and the feed | `documentation/console-and-events.md` |

`todo.md` is personal and gitignored. `CHANGELOG.md` is the changelog. `documentation/example/` is a sample set of questions, separate from `scenarios/`.

## Setup

```bash
pnpm install
```

Copy `.env.example` to `.env` in the repository root. It holds `MONGODB_URI` and `MONGODB_DB_NAME`. LM Studio's address, the optional LM Studio token, cloud API keys, the evaluation provider, and benchmark numbers are stored in the settings document. Set them on the Settings page. Paths, prompts, and shell flags stay in `backend/services/config.ts`. MongoDB setup is `documentation/mongodb-setup.md`.

## Commands

Root `package.json` scripts. Run them from the repository root. Frontend scripts are `dev`, `build`, and `preview` in `frontend/package.json`.

| Command | What it does |
| --- | --- |
| `pnpm models` | Stores the LLMs currently in LM Studio (`type` `llm` only). Listed models are active. Models that leave stay stored with `active: false`. `--dry-run` writes nothing and does not call LM Studio. |
| `pnpm scenarios` | Reads the question files and updates the scenario catalog. Keeps each scenario's `mode`. New scenarios get `update`. `--dry-run` writes nothing. |
| `pnpm benchmark` | Loads one model at a time, asks the questions, and inserts transcripts and stats. Flags: `--dry-run`, `--scenario`, `--force-mode`. A dry run records a job and writes no transcripts. |
| `pnpm evaluate` | Sends transcripts to the evaluation provider saved in Settings and inserts scores after a batch succeeds. Flags: `--scenario`, `--force`, `--dry-run`, `--batch-size`. Providers are `grok_api`, `openai`, `gemini`, `anthropic`, and `lm_studio`. |
| `pnpm import-data` | Inserts dated copies from `scenarios/`, `results/`, and `archive/`. Does not replace documents already stored. `--dry-run` writes nothing. `pnpm import` is pnpm's lockfile command and does not run this script. |
| `pnpm api` | Serves settings, `GET /api/events/stream`, and job start and cancel on `127.0.0.1:8787`. Returns the public settings snapshot. Does not return keys. `GET /api/settings/models` calls the selected provider. |

The shells are `backend/shell/models.ts`, `scenarios.ts`, `benchmark.ts`, `evaluate.ts`, `import.ts`, and `server.ts`.

`--scenario` is one token, a scenario id such as `function/fetch weather`. Quote names with spaces:

```bash
pnpm benchmark --dry-run --scenario "code/fim 1"
```

Modern pnpm forwards arguments directly. Do not use the extra `--` separator. This repo uses pnpm 12.25.1. `pnpm-workspace.yaml` allows the `esbuild` install script. A bare `--` is passed to `tsx`, which exits with `Unknown option: --` before `.env` is applied.

```bash
pnpm models --dry-run
pnpm scenarios --dry-run
pnpm benchmark --dry-run --scenario "bug/cam parsing"
pnpm evaluate --scenario "function/fetch weather"
```

`pnpm benchmark` and `pnpm evaluate` are stricter in a few places. A chat reply that is missing or not text fails that unit and does not write a transcript. An empty string from the model is still a successful turn. Ctrl-C finishes the current unit, unloads a loaded model, and exits 130. A second `pnpm benchmark` or `pnpm evaluate` exits while that command is already running. Whole numbers in stored JSON are integers. Context percent uses half-even rounding. A dry run records a job and writes no transcripts or scores.

Run `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, and `pnpm import-data` only when the user asked for that run. They call LM Studio, can spend API credits, and write MongoDB.

## Before you finish

GitHub CI runs `pnpm lint` and `pnpm typecheck` on every pull request. Both must exit 0 before the work is finished. Run them from the repository root. Do not report the work as done until you have seen those exits.

`pnpm lint` is `biome check .`. It checks the whole tree, including format and import order. Checking only the files you remember editing is not enough. `pnpm lint:fix` applies Biome's safe fixes. Run `pnpm lint` again after that and leave it clean.

`pnpm typecheck` is `tsc --noEmit` for `backend/` and `shared/`. It does not typecheck `frontend/`. When a file under `frontend/` changes, also run `pnpm --dir frontend exec tsc -b --pretty false`. CI does not run the frontend build. A frontend type error still has to be fixed before you finish.

## Layout

Edit these:

- `backend/shell/` and `backend/services/`
- `backend/db/`
- `shared/types/` for the collection types the backend and the frontend share
- `backend/services/config.ts` for shared defaults
- `documentation/`, `README.md`, `CHANGELOG.md`, `.env.example`
- Scenario sources under `scenarios/`: `test.json`, `question*.md`, `system.md`, `inference.json`

`frontend/` is the React app. `tests/backend/` and `tests/frontend/` are empty.

The services write MongoDB. Change the service, not a generated view. Question files stay on disk. `pnpm scenarios` copies them onto the newest scenario document.

## Data rules

- The `models` collection is the current list. `active: true` means LM Studio listed that model on the last `pnpm models` run. Inactive models stay. Nothing is deleted.
- A scenario is any folder under `scenarios/` that contains `test.json`. The id is the relative path with forward slashes.
- A scenario is complete when every active model has a stored result for the current scenario version. A result counts when `scenario_version.created` matches that version. An imported result with no scenario version counts when its questions, system prompt, and inference match that version. Status is `none`, `partial`, or `complete`.
- Modes: `none` (skip), `update` (skip a model when the newest result is the same snapshot), `refresh` (insert another dated result). New scenarios get `update`. `--force-mode` overrides every scenario for that run.
- Questions are `question1.md`, `question2.md`, … with no gaps. The loader stops at the first missing number.
- Resolve `system.md` and `inference.json` from the scenario folder, then each parent, then `scenarios/`. The nearest file replaces the ones above it. An inline `system` string in `test.json` wins. `test.json` can set `"system_prompt": false`.
- A benchmark run inserts a new result. It stores the model snapshot, the inference settings that were used, and the scenario version. The transcript document is written last in the unit. A failed unit leaves the previous documents in place.
- `pnpm evaluate` writes a batch only after it succeeds. The score document is written last. An evaluation must point at the result snapshots that were scored. `--force` replaces those documents only after the first new batch succeeds.
- Context length is the loaded LM Studio `load_config.context_length`, then the winning `inference.json`, then the default context length saved in Settings (seeded at 16384).
- `used_ram: true` means system RAM rose by at least `ramSpillThresholdPercent` of `installedRamGb` while that model ran.
- `pnpm import-data` does not replace documents already stored. The file implementations in `backend/services/storage/` stay for the question scan and the import. They are not a fallback when a transcript, stats, score, or evaluation document is missing.

## MongoDB MCP

- The MongoDB MCP tools are available.
- Use them when you need to list collections, inspect schemas, count documents, or verify data.
- Prefer read-only operations unless the user explicitly asks for writes.
- Connection details live in `documentation/mongodb-setup.md` and `documentation/mongodb.md`.

## Editing

Change a question, `test.json`, `system.md`, or `inference.json` only when the user wants that test changed. The same wording is what makes the model comparison fair.

`documentation/instructions.md` is sent to the judge on every batch. Edit it when the scoring contract changes.

## When behavior changes

Update the doc in the table above that describes the change. Update `documentation/lm-benchmark.md` when the briefing would be wrong. Add a dated entry at the top of `CHANGELOG.md`.

Keep these aligned with the shells: `README.md`, `documentation/get-started.md`, `documentation/evaluation.md`, `documentation/lm-benchmark.md`, `documentation/mongodb.md`, `documentation/console.md`, `documentation/event-system.md`, `documentation/console-and-events.md`, and `.env.example`. `documentation/console.md` and `documentation/event-system.md` stay generic. App names, collections, shells, and routes for this topic belong in `documentation/console-and-events.md`.

## Code style

Match the file you are editing.

- One shell file per command under `backend/shell/`. It parses `process.argv`, calls `run(options)`, and exits with the code from `follow`.
- One workflow folder under `backend/services/`, exposing `run(options)`.
- Shared paths, prompts, and shell flags live in `backend/services/config.ts`. Secrets and the LM Studio address are stored in the settings document.
- Imports use a `.js` extension.
- Print one clear error line and exit 1 for a bad option.
- Comments explain a constraint.
- Windows is a development target. Anthropic requests send the max tokens saved in Settings. The OpenAI-compatible backends do not.

## Leave these alone

- Do not commit `.env`, `meta/`, `archive/`, `todo.md`, or `__pycache__/`.
- Do not put API keys or machine secrets in `backend/services/config.ts` or in docs.
- Do not delete or rewrite `results/` or `archive/` as a cleanup. `pnpm import-data` copies them. It does not delete them.
- Do not change `dryRun`, `forceMode`, or `evalDryRun` and leave them that way.
- Do not load or unload LM Studio models, and do not call the xAI, OpenAI, Gemini, or Anthropic APIs, unless the user asked for that run.
- Do not treat `todo.md` as a backlog. It is local. Ask before starting an item from it.
- Do not reformat unrelated code.
- Do not run the Python scripts in `benchmark/`.

## Commits

Commit when the user asks. Stage the source you changed and the docs that describe it. Leave generated result files out unless the user asked to keep that run.
