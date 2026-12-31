# AGENTS.md

Instructions for a coding agent. Run commands from the repo root.

The working app is the TypeScript services, API, and UI. A shell in `backend/shell/` parses arguments and calls a service `run(options)`. The service writes MongoDB through `backend/db/`. MongoDB is the source of truth. A missing document is missing. The scenario document holds the questions. `pnpm scenarios` updates the single live document for each scenario id.

`documentation/data-and-behavior.md` is the data and behavior contract. The services own that contract. The API, the UI, and the shells follow the services. When a shell and a service disagree, the service wins and the shell is updated. When a service and `documentation/data-and-behavior.md` disagree, the service wins and the document is updated. `documentation/lm-benchmark.md` is a briefing for models outside the repo. This file is how to change the code.

## Branching

Use `next` for all commits and pull requests until the user moves the project to `main`. Branch from `next`. Open pull requests into `next`. Do not commit to `main`, open a pull request into `main`, or merge into `main`. `next` merges into `main` only after the release gate, when the user says the project is moving to `main`.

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

Before editing `frontend/` UI or styles, read the project skill `ui-style-guide`. For React component and view code, read the user skill `react-component-style`. When adding or moving files, read the user skill `project-structure`.

## Project

`pnpm models`, `pnpm scenarios`, `pnpm benchmark`, and `pnpm evaluate` ask local models in LM Studio a series of questions, save answers and speed numbers in MongoDB, and can send those answers to an evaluation model to score them. The evaluation model can be a cloud model or a model in LM Studio.

Two `package.json` files. Root package covers the backend and project. `frontend/` package covers the React app. `pnpm-workspace.yaml` includes `frontend`, so `pnpm install` from the root installs both. Frontend scripts: run from `frontend/` or as `pnpm --dir frontend <script>`.

`shared/types` holds MongoDB document interfaces and shared types. `tests/` folders are empty.

## Docs

| Change | Read |
| --- | --- |
| Project introduction | `README.md` |
| Data shapes, keys, rules, behavior | `documentation/data-and-behavior.md` |
| User interface | `documentation/user-interface.md` |
| Shells, options, question folders | `documentation/get-started.md` |
| MongoDB collections | `documentation/mongodb.md` |
| MongoDB setup | `documentation/mongodb-setup.md` |
| Scoring and the evaluation model | `documentation/evaluation.md` |
| Evaluation instructions | `documentation/instructions.md` |
| External briefing | `documentation/lm-benchmark.md` |
| Hand workflow | `documentation/manual workflow/workflow.md` |
| Pure console component | `documentation/console.md` |
| Generic event feed | `documentation/event-system.md` |
| App console + events | `documentation/console-and-events.md` |

Read the single doc the table names for the change.

`todo.md` is personal and gitignored. `CHANGELOG.md` is the changelog. `documentation/example/` is a sample set, separate from `data/scenarios/`.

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
| `pnpm scenarios` | Reads question files and updates the single live scenario document for each id. `--dry-run` writes nothing. |
| `pnpm benchmark` | Loads one model at a time and asks the questions. Run fills missing results. Update replaces the selected pairs. Flags: `--dry-run`, `--update`, `--scenario`, `--model`. |
| `pnpm evaluate` | Sends transcripts to the evaluation model saved in Settings. Run is incremental. `--force` is Update. Flags: `--scenario`, `--model`, `--force`, `--dry-run`, `--batch-size`. |
| `pnpm import-data` | Inserts copies from `data/scenarios/` and `data/results/`. Does not replace existing documents. `--json` reads a benchmark export. `--dry-run` writes nothing. |
| `pnpm export-data` | Writes benchmark JSON and schema metadata to `data/export/`. `--path` names another folder. `--dry-run` writes nothing. |
| `pnpm api` | Serves settings, `GET /api/events/stream`, and job start/cancel on `127.0.0.1:8787`. Public settings snapshot only (no keys). |

Shells: `backend/shell/models.ts`, `scenarios.ts`, `benchmark.ts`, `evaluate.ts`, `import.ts`, `export.ts`, `server.ts`.

`--scenario` is one token (scenario id such as `function/fetch weather`). Quote names with spaces. Modern pnpm forwards arguments directly — do not use an extra `--` separator.

Run `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, `pnpm import-data`, and `pnpm export-data` only when the user asked. They call LM Studio, can spend API credits, and write MongoDB or export files.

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
- Scenario sources under `data/scenarios/` (read by `pnpm scenarios` and import): `test.json`, `question*.md`, `system.md`

`frontend/` is the React app. There is no `src/` directory. Screens live in `frontend/views/`. Services write MongoDB — change the service, not a generated view.

## Data rules

See `documentation/data-and-behavior.md`.

- `models` collection is the current list. `active: true` means LM Studio listed it on the last `pnpm models` run. Inactive models stay while any data references them. The API cleanup pass removes an inactive model that nothing references. A models refresh does not delete models.
- A scenario is any folder under `data/scenarios/` that contains `test.json`. Id = relative path with forward slashes. There is one live document per id.
- Benchmark and Evaluate use Run and Update. An empty selection means all eligible rows. Run fills missing results or scores uncovered models. Update replaces the selection. There is no Modified mode.
- Changing questions, the system prompt, or the scenario context size hard-deletes every result, evaluation, score, scenario stats document, and pin for that scenario. Inference overrides stay.
- Changing or deleting an inference override hard-deletes the result for that scenario + model and clears that model's evaluation coverage. Other models stay.
- Results and evaluations are always hard-deleted. Only scenarios use soft-delete (`deleted_at`). Deleting a scenario also hard-deletes its associated data.
- A successful benchmark replaces the result and clears that model's evaluation coverage. A failed unit keeps the previous result. The result stores the inference settings that were sent.
- `pnpm evaluate` Run is incremental. `--force` is Update and replaces the evaluation for the selection.
- Context length: pair override, then scenario context size, then the Settings benchmark default, then leave it unset for LM Studio.
- `pnpm import-data` reads `data/scenarios/` and `data/results/` and does not replace existing documents. `--json` reads a benchmark export, checks the metadata first, and does not migrate documents.
- `pnpm export-data` writes benchmark JSON and schema metadata. The file omits the data key and encrypted secrets.

## MongoDB

Use `documentation/mongodb.md` and `documentation/mongodb-setup.md` for collection shapes and connection details. Prefer read-only inspection unless the user explicitly asks for writes.

## Editing

Change a question, `test.json`, or `system.md` only when the user wants that test changed (same wording keeps comparisons fair). After import the scenario document is the source.

`documentation/instructions.md` is sent to the evaluation model on every batch. Edit it when the scoring contract changes.

When behavior changes: update the service first, then the matching shell if its flags or messages would be wrong, then the relevant doc in the table above, update `documentation/lm-benchmark.md` and `documentation/data-and-behavior.md` if the briefing or rules would be wrong, and add a dated entry at the top of `CHANGELOG.md`.

## Code style

Match the file you are editing. The Stack section names the skills that add more rules.

- One shell file per command under `backend/shell/`. It parses `process.argv`, calls `run(options)`, and exits with the code from `follow`. A shell does not call the HTTP API, and it does not write MongoDB itself.
- One workflow folder under `backend/services/`, exposing `run(options)`. Workflow rules, job records, and database writes live here. After a service or rule change, keep the matching shell as a thin caller of that same `run(options)`.
- Shared paths, prompts, and shell flags live in `backend/services/config.ts`. Secrets and the LM Studio address are stored in the settings document.
- Imports use a `.js` extension.
- Print one clear error line and exit 1 for a bad option.
- Comments explain a constraint.
- Windows is a development target.

## Leave these alone

- Do not commit `.env`, `meta/`, `todo.md`, or `__pycache__/`.
- Do not put API keys or machine secrets in `backend/services/config.ts` or in docs.
- Do not delete or rewrite `data/results/` as cleanup. `pnpm import-data` copies `data/scenarios/` and `data/results/`.
- Do not load or unload LM Studio models, and do not call the xAI, OpenAI, Gemini, or Anthropic APIs, unless the user asked for that run.
- Do not treat `todo.md` as a backlog. It is local. Ask before starting an item from it.
- Do not reformat unrelated code.
- Do not restore the previous Python app on this branch. It remains on `main` and in git history.

## Commits

Commit when the user asks. Stage the source you changed and the docs that describe it. Leave generated result files out unless the user asked to keep that run. Commit on a branch from `next`. Pull requests merge into `next` until the user moves the project to `main`.
