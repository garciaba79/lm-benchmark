# Evaluating Results with a Cloud Model

`pnpm evaluate` sends the stored transcripts for a scenario to one evaluation provider. The model returns a JSON score table. The service stores that table and the conversation in MongoDB after the batch succeeds. The shell is `backend/shell/evaluate.ts`.

## Quick start

1. Open Settings and choose the provider and model. A new settings document selects Grok. The model list is fetched when the model field is used. Grok shows `grok-4.3` as a suggestion when that id is in the list.
2. Enter that provider's API key on the same page. The page reports whether a key is saved and does not show the key. LM Studio evaluation uses the LM Studio address and optional token. It does not use a cloud key.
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
| `--dry-run` | Print the plan. Do not call the provider and do not write scores. A job document is still recorded. A missing API key is a warning. |
| `--batch-size <n>` | How many transcripts to send at once. A whole number of at least 1. The default is the batch size saved in Settings (seeded at 5). |

An unknown option exits 1.

A model is already evaluated when the newest score links that model's newest result as `{ scenario, key, created }`. A new scenario version is not linked by the previous score, so the next run scores it and stores a new evaluation. An imported score with no `results` list still covers an imported result that has no scenario version. `--force` starts a new score table either way.

Ctrl-C finishes the current batch, then exits 130. A second `pnpm evaluate` exits while one is already running.

## What it stores

Document shapes are in [mongodb.md](mongodb.md).

- A `scores` document for the scenario. One row per model, plus `summary`, `takeaways`, `practical`, and `notes`. A finished batch inserts a new dated copy. This document is written last.
- An `evaluations` document for the judge conversation. `results` lists the result snapshots that were scored, each as `{ scenario, key, created }`. The write is refused when that list is missing or a listed model has no result.
- A `jobs` document for the run, including a dry run.

Each model row stores `key`, `avg_tps`, `correctness`, `quality`, `task_understanding`, `instruction_following`, `usefulness`, `faithfulness`, `pros`, `cons`, and `notes`. Scores are integers from 0 to 100, or `null`. The service fills `key` and `avg_tps` from the stored transcript. `grok_api` and `openai` ask the API for this JSON shape. `gemini`, `anthropic`, and `lm_studio` do not, and the service still checks the reply. New score and evaluation documents also store `provider`.

A failed batch leaves the previous score document in place.

## Configuration

The provider, model, batch size, timeout, and Anthropic max tokens are saved in Settings. `evalDryRun` and `evalBatchPrompt` stay in `backend/services/config.ts`.

| Setting | Seed | Purpose |
| --- | --- | --- |
| Provider | `grok_api` | `grok_api`, `openai`, `gemini`, `anthropic`, or `lm_studio` |
| Model | empty | Filled from the provider's model list the first time that list is fetched. A saved id is kept even if a later list omits it |
| Batch size | `5` | Transcripts per request. `--batch-size` overrides one run |
| Timeout | `600` | Seconds for one API call |
| Max tokens | `8192` | Anthropic `max_tokens`. The API requires this field |
| `evalDryRun` | `false` | Dry-run when true, even without `--dry-run` |
| `evalBatchPrompt` | see the file | Short text sent with the current JSON and the new transcripts |

There is no fallback from one provider's key to another. Keys are encrypted in the settings document. The data key file is outside the repository.

| Provider | Endpoint |
| --- | --- |
| `grok_api` | `https://api.x.ai/v1` |
| `openai` | `https://api.openai.com/v1` |
| `gemini` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `anthropic` | `https://api.anthropic.com/v1/messages` |
| `lm_studio` | The LM Studio address saved in Settings |

Grok, OpenAI, and Gemini use the OpenAI chat protocol. Grok and OpenAI send the score JSON schema. Gemini does not. Anthropic requests send `anthropic-version: 2023-06-01` and the saved max tokens as `max_tokens`. The OpenAI-compatible providers do not send a max-token cap. LM Studio evaluation unloads loaded instances, loads the chosen model, and calls `POST /api/v1/chat`. It unloads again when the run finishes, fails, or is cancelled. It does not send the JSON schema.

A new score document and a new evaluation document store `provider` next to the model id. Older documents are left unchanged.

Instructions for the evaluation live in [instructions.md](instructions.md).

## Partial updates

A model is scored when its row is in the current score document. The next run sends the keys that are missing. Each request contains the instructions, the current JSON, and the new transcripts. The service merges the reply by key and keeps a row the reply omits.

`--force` clears that conversation for the run and starts a new score table in memory. The database is replaced only after the first new batch succeeds.

`usage` on the evaluation is the judge API cost for this scenario: `requests`, `prompt_tokens`, `completion_tokens`, and `total_tokens`. A later run that scores only new models adds to those numbers. `--force` starts them over. A backend that does not report usage leaves the field out.
