# AGENTS.md

Instructions for a coding agent. Run commands from the repo root.

The working app is the TypeScript shells and services. A shell in `backend/shell/` parses arguments and calls a service `run(options)`. The service writes MongoDB through `backend/db/`. MongoDB is the source of truth. A missing document is missing. Question files stay on disk. `pnpm scenarios` copies them onto the newest scenario document.

`benchmark/` is the previous Python app. Do not run it or document it as the workflow. The `main` branch keeps the Python docs. Shells are the source of truth — when a doc and a shell disagree, follow the shell and update the doc.

`documentation/lm-benchmark.md` is a briefing for models outside the repo. This file is how to change the code.

## Stack

- Frontend: Vite + React 19 + TypeScript (strict), react-router-dom
- UI: Mantine v9 (`@mantine/core`, `@mantine/hooks`) — force radius 4px and heading weight 500
- Tables: `@tanstack/react-table` + `@tanstack/react-virtual` driving native Mantine `<Table>` / `<ScrollArea>`
- Icons: `lucide-react` (strokeWidth 1.65)
- Styling: CSS Modules + CSS variables (no Tailwind, no runtime CSS-in-JS)
- Markdown: `@tanstack/markdown`
- Backend: Hono API + MongoDB (source of truth), shells in `backend/shell/`
- Package manager: pnpm
- Lint/format: Biome
- Local models: LM Studio

Style details live in skills: `ui-style-guide`, `react-component-style`, `project-structure`.

## Project

`pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` ask local models in LM Studio a series of questions, save answers and speed numbers in MongoDB, and can send those answers to one cloud model to rank and score them. `pnpm import-data` inserts dated copies from `scenarios/`, `results/`, and `archive/` without replacing existing documents.

Two `package.json` files. Root package covers the backend and project. `frontend/` package covers the React app. `pnpm-workspace.yaml` includes `frontend`, so `pnpm install` from the root installs both. Frontend scripts: run from `frontend/` or as `pnpm --dir frontend <script>`.

`shared/types` holds MongoDB document interfaces and shared types. `tests/` folders are empty.

## Docs

| Change | Read |
| --- | --- |
| Project introduction | `README.md` |
| Shells, options, question folders | `documentation/get-started.md` |
| MongoDB collections | `documentation/mongodb.md` |
| MongoDB setup | `documentation/mongodb-setup.md` |
| Scoring and judge settings | `documentation/evaluation.md` |
| Judge instructions | `documentation/instructions.md` |
| External briefing | `documentation/lm-benchmark.md` |
| Hand workflow | `documentation/workflow.md` |
| Pure console component | `documentation/console.md` |
| Generic event feed | `documentation/event-system.md` |
| App console + events | `documentation/console-and-events.md` |

`todo.md` is personal and gitignored. `CHANGELOG.md` is the changelog. `documentation/example/` is a sample set, separate from `scenarios/`.

## Setup

```bash
pnpm install
```

Copy `.env.example` to `.env` in the root. It holds `MONGODB_URI` and `MONGODB_DB_NAME`. LM Studio address, optional token, cloud keys, evaluation provider, and benchmark numbers live in the settings document (set on the Settings page). Paths, prompts, and shell flags stay in `backend/services/config.ts`.

## Commands

Root scripts (run from repository root). Frontend scripts are `dev`, `build`, and `preview`.

| Command | What it does |
| --- | --- |
| `pnpm models` | Stores LLMs currently in LM Studio (`type` `llm` only). Listed = `active: true`. Models that leave stay with `active: false`. `--dry-run` writes nothing. |
| `pnpm scenarios` | Reads question files and updates the scenario catalog. Keeps each scenario's `mode`. New scenarios get `update`. `--dry-run` writes nothing. |
| `pnpm benchmark` | Loads one model at a time, asks questions, inserts transcripts and stats. Flags: `--dry-run`, `--scenario`, `--force-mode`. Dry run records a job and writes no transcripts. |
| `pnpm evaluate` | Sends transcripts to the provider saved in Settings and inserts scores after a batch succeeds. Flags: `--scenario`, `--force`, `--dry-run`, `--batch-size`. Providers: `grok_api`, `openai`, `gemini`, `anthropic`, `lm_studio`. |
| `pnpm import-data` | Inserts dated copies from `scenarios/`, `results/`, and `archive/`. Does not replace existing documents. `--dry-run` writes nothing. (`pnpm import` is pnpm's lockfile command.) |
| `pnpm api` | Serves settings, `GET /api/events/stream`, and job start/cancel on `127.0.0.1:8787`. Public settings snapshot only (no keys). |

Shells: `backend/shell/models.ts`, `scenarios.ts`, `benchmark.ts`, `evaluate.ts`, `import.ts`, `server.ts`.

`--scenario` is one token (scenario id such as `function/fetch weather`). Quote names with spaces. Modern pnpm forwards arguments directly — do not use an extra `--` separator.

```bash
pnpm models --dry-run
pnpm scenarios --dry-run
pnpm benchmark --dry-run --scenario "bug/cam parsing"
pnpm evaluate --scenario "function/fetch weather"
```

`pnpm benchmark` and `pnpm evaluate` are stricter: a missing or non-text chat reply fails that unit (no transcript). An empty string is still a successful turn. Ctrl-C finishes the current unit, unloads the model, and exits 130. A second run of the same command exits while one is already running. Whole numbers in stored JSON are integers. Context percent uses half-even rounding.

Run `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, and `pnpm import-data` only when the user asked. They call LM Studio, can spend API credits, and write MongoDB.

## Before you finish

GitHub CI runs `pnpm lint` and `pnpm typecheck` on every PR. Both must exit 0. Run from the repository root.

- `pnpm lint` = `biome check .` (whole tree, including format and import order). `pnpm lint:fix` applies safe fixes; re-run `pnpm lint` and leave it clean.
- `pnpm typecheck` = `tsc --noEmit` for `backend/` and `shared/`. It does **not** typecheck `frontend/`. When a file under `frontend/` changes, also run `pnpm --dir frontend exec tsc -b --pretty false`.

Do not report work as done until you have seen those exits.

## Layout

Edit these:

- `backend/shell/` and `backend/services/`
- `backend/db/`
- `shared/types/` (shared collection types)
- `backend/services/config.ts` (shared defaults)
- `documentation/`, `README.md`, `CHANGELOG.md`, `.env.example`
- Scenario sources under `scenarios/`: `test.json`, `question*.md`, `system.md`, `inference.json`

`frontend/` is the React app. Services write MongoDB — change the service, not a generated view. Question files stay on disk.

## Data rules

- `models` collection is the current list. `active: true` means LM Studio listed it on the last `pnpm models` run. Inactive models stay. Nothing is deleted.
- A scenario is any folder under `scenarios/` that contains `test.json`. Id = relative path with forward slashes.
- A scenario is complete when every active model has a stored result for the current scenario version. Status is `none`, `partial`, or `complete`.
- Modes: `none` (skip), `update` (skip a model when the newest result matches the snapshot), `refresh` (insert another dated result). New scenarios get `update`. `--force-mode` overrides every scenario for that run.
- Questions are `question1.md`, `question2.md`, … with no gaps. Loader stops at the first missing number.
- Resolve `system.md` and `inference.json` from the scenario folder, then each parent, then `scenarios/`. Nearest file wins. An inline `system` string in `test.json` wins. `test.json` can set `"system_prompt": false`.
- A benchmark run inserts a new result (model snapshot, inference settings used, scenario version). Transcript is written last in the unit. A failed unit leaves previous documents in place.
- `pnpm evaluate` writes a batch only after it succeeds. Score document is written last. `--force` replaces documents only after the first new batch succeeds.
- Context length: loaded LM Studio `load_config.context_length`, then winning `inference.json`, then default saved in Settings (seeded at 16384).
- `used_ram: true` means system RAM rose by at least `ramSpillThresholdPercent` of `installedRamGb` while that model ran.
- `pnpm import-data` does not replace existing documents. File implementations in `backend/services/storage/` stay for the question scan and import; they are not a fallback for missing transcripts, stats, scores, or evaluations.

## MongoDB

Use `documentation/mongodb.md` and `documentation/mongodb-setup.md` for collection shapes and connection details. Prefer read-only inspection unless the user explicitly asks for writes.

## Editing

Change a question, `test.json`, `system.md`, or `inference.json` only when the user wants that test changed (same wording keeps comparisons fair).

`documentation/instructions.md` is sent to the judge on every batch. Edit it when the scoring contract changes.

When behavior changes: update the relevant doc in the table above, update `documentation/lm-benchmark.md` if the briefing would be wrong, and add a dated entry at the top of `CHANGELOG.md`.

Keep these aligned with the shells: `README.md`, `documentation/get-started.md`, `documentation/evaluation.md`, `documentation/lm-benchmark.md`, `documentation/mongodb.md`, `documentation/console.md`, `documentation/event-system.md`, `documentation/console-and-events.md`, and `.env.example`. `console.md` and `event-system.md` stay generic. App-specific names, collections, shells, and routes belong in `console-and-events.md`.

## Code style

Match the file you are editing. Additional rules live in the skills listed under Stack.

- One shell file per command under `backend/shell/`. It parses `process.argv`, calls `run(options)`, and exits with the code from `follow`.
- One workflow folder under `backend/services/`, exposing `run(options)`.
- Shared paths, prompts, and shell flags live in `backend/services/config.ts`. Secrets and the LM Studio address are stored in the settings document.
- Imports use a `.js` extension.
- Print one clear error line and exit 1 for a bad option.
- Comments explain a constraint.
- Windows is a development target.

## Leave these alone

- Do not commit `.env`, `meta/`, `archive/`, `todo.md`, or `__pycache__/`.
- Do not put API keys or machine secrets in `backend/services/config.ts` or in docs.
- Do not delete or rewrite `results/` or `archive/` as cleanup. `pnpm import-data` copies them; it does not delete them.
- Do not change `dryRun`, `forceMode`, or `evalDryRun` and leave them that way.
- Do not load or unload LM Studio models, and do not call the xAI, OpenAI, Gemini, or Anthropic APIs, unless the user asked for that run.
- Do not treat `todo.md` as a backlog. It is local. Ask before starting an item from it.
- Do not reformat unrelated code.
- Do not run the Python scripts in `benchmark/`.

## Commits

Commit when the user asks. Stage the source you changed and the docs that describe it. Leave generated result files out unless the user asked to keep that run.