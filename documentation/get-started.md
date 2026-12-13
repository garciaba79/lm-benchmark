# Usage

How to run the shells, how the question folders are laid out for import, and where the runs are stored. The project introduction is the root [README](../README.md). Data rules are in [data-and-behavior.md](data-and-behavior.md).

## Setup

- Node.js and pnpm 12.25.1. The root `package.json` sets `"packageManager": "pnpm@12.25.1"`.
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
| `pnpm benchmark` | `backend/shell/benchmark.ts` | Loads one active model at a time, asks that scenario's questions, and replaces the result for each selected scenario + model pair. | `--dry-run`, `--scenario <id>` |
| `pnpm evaluate` | `backend/shell/evaluate.ts` | Sends stored transcripts to the evaluation provider. Incremental by default. | `--dry-run`, `--scenario <id>`, `--force`, `--batch-size <n>` |
| `pnpm import-data` | `backend/shell/import.ts` | Inserts copies from `scenarios/`, `results/`, and `archive/`. Leaves documents that are already stored. | `--dry-run` |
| `pnpm api` | `backend/shell/server.ts` | Serves settings, the stored model list, the scenario list, the console event stream, and job start and cancel on `127.0.0.1:8787`. | none |

`pnpm import` is pnpm's lockfile command. It does not run the import.

## Modes

Modes exist only in the UI as filters (All, Selection, Modified, Missing). They are not stored on documents and are not shell flags. The service receives the resolved lists of scenario ids and model keys and replaces the matching results.

## What is stored

A result is one document per scenario id + model key. It records the model snapshot, the exact inference settings used, the questions, the system prompt, the transcript, and the metrics. Re-running the pair replaces the document.

An evaluation is one document per scenario id + judge. It is incremental by default and stores the list of result keys it scored.

Inference overrides are one document per scenario id + model key. The scenario document holds only a context-size override.

See [data-and-behavior.md](data-and-behavior.md) for the full rules and [user-interface.md](user-interface.md) for the pages.
