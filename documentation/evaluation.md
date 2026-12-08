# Evaluating Results with a Cloud Model

`pnpm evaluate` sends the stored transcripts for a scenario to one cloud model. The model returns a JSON score table. The service stores that table and the judge conversation in MongoDB after the batch succeeds. The shell is `backend/shell/evaluate.ts`.

## Quick start

1. Leave `evalBackend` and `evalModel` in `backend/services/config.ts`, or change them there. The default backend is `grok_api` and the default model is `grok-4.3`. The model name comes from that file. A value in `.env` does not override it.
2. Put that backend's key in the repository-root `.env`. `grok_api` reads `GROK_API_KEY` only.
3. From the repository root, run:

```bash
pnpm evaluate
```

## Options

```bash
pnpm evaluate --scenario logic/snail
pnpm evaluate --scenario "code/fim 1"
pnpm evaluate --force
pnpm evaluate --dry-run
pnpm evaluate --batch-size 3
```

Pass the flags on the command. Do not put a `--` before them.

| Option | Effect |
| --- | --- |
| `--scenario <id>` | Score one scenario. The id is the path under `scenarios/`, such as `function/fetch weather`. A missing id exits 1. |
| `--force` | Start a new score table for this run. The new documents are written only after the first batch succeeds. |
| `--dry-run` | Print the plan. Do not call the cloud API and do not write scores. A job document is still recorded. A missing API key is a warning. |
| `--batch-size <n>` | How many transcripts to send at once. A whole number of at least 1. The default is `evalBatchSize` (5). |

An unknown option exits 1.

Ctrl-C finishes the current batch, then exits 130. A second `pnpm evaluate` exits while one is already running.

## What it stores

Document shapes are in [mongodb.md](mongodb.md).

- A `scores` document for the scenario. One row per model, plus `summary`, `takeaways`, `practical`, and `notes`. A finished batch inserts a new dated copy. This document is written last.
- An `evaluations` document for the judge conversation. `results` lists the result snapshots that were scored, each as `{ scenario, key, created }`. The write is refused when that list is missing or a listed model has no result.
- A `jobs` document for the run, including a dry run.

Each model row stores `key`, `avg_tps`, `correctness`, `quality`, `task_understanding`, `instruction_following`, `usefulness`, `faithfulness`, `pros`, `cons`, and `notes`. Scores are integers from 0 to 100, or `null`. The service fills `key` and `avg_tps` from the stored transcript. `grok_api` and `openai` ask the API for this JSON shape. `gemini` and `anthropic` do not, and the service still checks the reply.

A failed batch leaves the previous score document in place.

## Configuration

Settings live in `backend/services/config.ts`.

| Setting | Default | Purpose |
| --- | --- | --- |
| `evalBackend` | `grok_api` | `grok_api`, `openai`, `gemini`, or `anthropic` |
| `evalModel` | `grok-4.3` | Cloud model name |
| `evalBatchSize` | `5` | Transcripts per request. `--batch-size` overrides one run. |
| `evalTimeoutSeconds` | `600` | Seconds for one API call |
| `evalMaxTokens` | `8192` | Anthropic `max_tokens`. The API requires this field. |
| `evalDryRun` | `false` | Dry-run when true, even without `--dry-run` |
| `evalBatchPrompt` | see the file | Short text sent with the current JSON and the new transcripts |

`EVAL_BASE_URL` overrides the OpenAI-compatible URL. Empty means the default below. Anthropic does not use that override. It always posts to `https://api.anthropic.com/v1/messages`.

The Settings page shows this judge, the batch size, the timeout, and whether each key is set. It reads `GET /api/settings` from `pnpm api`. It does not show key values and does not change these settings.

Private keys go in `.env` (copy from `.env.example`). Each backend reads its own variable. There is no fallback from one key to another.

| Backend | Key | Endpoint |
| --- | --- | --- |
| `grok_api` | `GROK_API_KEY` | `https://api.x.ai/v1` |
| `openai` | `OPENAI_API_KEY` | `https://api.openai.com/v1` |
| `gemini` | `GEMINI_API_KEY` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `anthropic` | `ANTHROPIC_API_KEY` | `https://api.anthropic.com/v1/messages` |

Anthropic requests send `anthropic-version: 2023-06-01` and `evalMaxTokens` as `max_tokens`. The OpenAI-compatible backends do not send a max-token cap.

Instructions for the judge live in [instructions.md](instructions.md).

## Partial updates

A model is scored when its row is in the current score document. The next run sends the keys that are missing. Each request contains the instructions, the current JSON, and the new transcripts. The service merges the reply by key and keeps a row the reply omits.

`--force` clears that conversation for the run and starts a new score table in memory. The database is replaced only after the first new batch succeeds.

`usage` on the evaluation is the judge API cost for this scenario: `requests`, `prompt_tokens`, `completion_tokens`, and `total_tokens`. A later run that scores only new models adds to those numbers. `--force` starts them over. A backend that does not report usage leaves the field out.
