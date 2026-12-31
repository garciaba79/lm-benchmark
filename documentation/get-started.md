# Usage

How to run the shells, how the question folders are laid out for import, and where the runs are stored. The project introduction is the root [README](../README.md). Data rules are in [data-and-behavior.md](data-and-behavior.md).

## Setup

- Node.js 26.15.1 or newer, and pnpm 12.25.1. The root `.nvmrc` pins `26.15.1`. The root `package.json` sets `"engines": { "node": ">=26.15.1" }` and `"packageManager": "pnpm@12.25.1"`. Node 26 does not include Corepack; install it with `npm install -g corepack` if `pnpm` is missing.
- MongoDB. Start it and create the indexes with [mongodb-setup.md](mongodb-setup.md).
- LM Studio, with the local server running. The default address is `http://localhost:1234`.
- A cloud API key when you want scores.

From the repository root:

```bash
pnpm install
```

Copy `.env.example` to `.env`. The package scripts load that file. It holds the MongoDB connection. Cloud API keys, the LM Studio address, the evaluation provider, and benchmark numbers are saved on the Settings page.

`pnpm-workspace.yaml` includes the `frontend` package. `pnpm install` from the repository root installs both packages.

## Packages

The app has two `package.json` files. Each one owns its own commands.

| Package | File | What its commands cover |
| --- | --- | --- |
| `lm-benchmark` | `package.json` | The backend and the project. Shells, the API, lint, format, and the backend typecheck. |
| `frontend` | `frontend/package.json` | The React app. The dev server, the production build, and the preview server. |

Run a root command from the repository root. Run a frontend command from `frontend/`, or from the root as `pnpm --dir frontend <script>`.

## Shells

The shells live in `backend/shell/`. A shell reads the command line, calls the matching service `run(options)`, and prints that service's log. The service writes MongoDB. Run them from the repository root.

Modern pnpm forwards arguments directly. Do not put a `--` before the flags. Quote a scenario id that contains spaces.

| Command | Shell | What it does | Options |
| --- | --- | --- | --- |
| `pnpm models` | `backend/shell/models.ts` | Reads `GET /api/v1/models` and stores the installed LLMs. Listed models are active. Models that are no longer listed stay stored and are marked inactive. | `--dry-run` |
| `pnpm scenarios` | `backend/shell/scenarios.ts` | Reads the question folders and updates the single live scenario document for each id. | `--dry-run` |
| `pnpm benchmark` | `backend/shell/benchmark.ts` | Loads one active model at a time and asks that scenario's questions. Run fills missing results. `--update` replaces the selected pairs. | `--dry-run`, `--update`, `--scenario <id>`, `--model <key>` |
| `pnpm evaluate` | `backend/shell/evaluate.ts` | Sends stored transcripts to the evaluation model. The default Run is incremental. `--force` is Update. `--model` limits the scored models. | `--dry-run`, `--scenario <id>`, `--model <key>`, `--force`, `--batch-size <n>` |
| `pnpm import-data` | `backend/shell/import.ts` | Inserts copies from `data/scenarios/` and `data/results/`. Leaves documents that are already stored. `--json` reads a benchmark export instead. | `--dry-run`, `--json <path>` |
| `pnpm export-data` | `backend/shell/export.ts` | Writes benchmark JSON and schema metadata. The default folder is `data/export/`. | `--dry-run`, `--path <folder>` |
| `pnpm api` | `backend/shell/server.ts` | Serves settings, the stored model list, the scenario list, the console event stream, and job start and cancel on `127.0.0.1:8787`. | none |

`pnpm import` is pnpm's lockfile command. It does not run the import.

Question folders live in `data/scenarios/`. File results live in `data/results/`. `pnpm scenarios` reads the question folders. `pnpm import-data` reads both. `pnpm export-data` writes `data/export/benchmark.json` unless `--path` names another folder.

The export file starts with schema metadata: schema version, app version, and the export timestamp. It then holds scenarios, models, results, evaluations, scores, stats, and inference overrides. It does not hold the data key or encrypted secrets. `--json` on `pnpm import-data` reads that metadata first, checks the schema version, and does not migrate documents.

Backup and restore of the whole database use `mongodump` and `mongorestore`. See [mongodb-setup.md](mongodb-setup.md).

## Run and Update

Benchmark and Evaluate use two actions. They are not stored on documents and they are not a list of modes. An empty selection means all eligible rows. Run fills missing results, or scores results that are not already covered. Update replaces the selected results, or starts a fresh evaluation for the selection. `--force` on `pnpm evaluate` is Update.

## What is stored

A result is one document per scenario id + model key. It records the model snapshot, the inference settings that were sent, the questions, the system prompt, and the transcript. Update replaces that document and clears that model's evaluation coverage.

An evaluation is one conversation per scenario id + provider + evaluation model. The score table is a separate document for the same identity. Run keeps models whose result link still matches that judge. The link is scenario id, model key, and the result's `created` time.

Inference overrides are one document per scenario id + model key, and only when the user set a value that differs from LM Studio. The scenario document holds a context size and no other inference fields.

See [data-and-behavior.md](data-and-behavior.md) for the full rules and [user-interface.md](user-interface.md) for the pages.
