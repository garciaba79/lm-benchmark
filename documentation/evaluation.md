# Evaluating Results with a Cloud Model

`evaluate.py` sends the model result files from a scenario to a cloud model. The model returns a JSON score table. The script saves `results.json` and writes a readable `results.md` from that file.

## Quick start

1. Set `EVAL_BACKEND` and `EVAL_MODEL` in `benchmark/config.py`. The default backend is `grok_api` and the default model is `grok-4.3`.
2. Put that backend's key in the repository-root `.env`. `grok_api` reads `GROK_API_KEY` only. It does not use `OPENAI_API_KEY` or `GEMINI_API_KEY`.
3. From the repository root, run:

   ```bash
   python benchmark/evaluate.py
   ```

The Grok CLI plugin is still available (`EVAL_BACKEND = "grok_cli"`). It is not the default. See `grok-cli.md` if you use it. The plugin writes the prompt to a temp file and calls `grok --prompt-file`, so a long batch is not placed on the Windows command line.

## Common options

```bash
python benchmark/evaluate.py --scenario logic/snail             # one scenario
python benchmark/evaluate.py --scenario "code/fim 1"            # one scenario
python benchmark/evaluate.py --force                            # re-evaluate everything
python benchmark/evaluate.py --dry-run                          # show what would be sent
python benchmark/evaluate.py --batch-size 3                     # override batch size
```

## Node command

`pnpm evaluate` uses the same score rules as `python benchmark/evaluate.py` and writes the score table, judge conversation, and evaluation status to MongoDB. It leaves the files under `results/` as they are. Run it from the repository root. Modern pnpm forwards arguments directly; do not use the extra `--` separator when calling the package scripts.

```bash
pnpm evaluate --scenario "code/fim 1"
pnpm evaluate --force
pnpm evaluate --dry-run
pnpm evaluate --batch-size 3
```

`--dry-run` prints the plan and does not call the cloud API or write scores. It does record a job document. A batch is written only after it succeeds, so a failed batch leaves the previous score document in place. `--force` replaces that document only after the first new batch succeeds. Ctrl-C finishes the current batch and exits 130. A second `pnpm evaluate` exits while one is already running. An existing score file that cannot be parsed is left in place and is not replaced in the database.

Node backends are `grok_api`, `openai`, `gemini`, and `anthropic`. `grok_cli` stays on `python benchmark/evaluate.py`.

## What it writes

In each scenario results folder:

- `results.json` — the score table. One record per model, plus summary, takeaways, practical notes, and additional notes
- `results.md` — the same scores in a readable table
- `evaluation-<model>.json` — the conversation, plus `evaluated_keys`, `final_complete`, and `usage`
- `evaluation-<model>.md` — the same conversation in markdown
- `evaluation.json` — index of the `evaluation-<model>.json` files in the folder. Each entry has `model`, `file`, and `updated` (the file's modification time)
- `test.md` — updated with an “Evaluation status” section at the bottom

Each model record stores `key`, `avg_tps`, `correctness`, `quality`, `task_understanding`, `instruction_following`, `usefulness`, `faithfulness`, `pros`, `cons`, and `notes`. Scores are integers from 0 to 100, or `null`. The script fills `key` and `avg_tps` from its own result files. `grok_api` and `openai` ask the API for this JSON shape.

`--dry-run` prints the plan and does not write these files. It does not need a successful API call. It warns when the selected key is missing.

## Configuration

Settings live in `benchmark/config.py` under the EVALUATION SETTINGS section.

- `EVAL_BACKEND` — `"grok_api"` (default), `"openai"`, `"gemini"`, `"anthropic"`, or `"grok_cli"`
- `EVAL_BATCH_SIZE` — how many result files to send at once (default 5)
- `EVAL_MODEL` — cloud model name. This is the model the script uses. A value in `.env` does not override it
- `EVAL_BASE_URL` — optional override. Leave it empty to use the default URL for the backend
- `EVAL_TIMEOUT` — seconds for one API or CLI call. Every backend uses this value
- `EVAL_MAX_TOKENS` — Anthropic output cap. The API requires this field. The default is 8192, which is the Claude 3.5 output limit. Raise it when the Claude model you select allows a longer reply
- `EVAL_DRY_RUN` — default dry-run flag

Private keys go in `.env` (copy from `.env.example`). Each backend reads its own variable:

| Backend | Key | Default base URL |
|---------|-----|------------------|
| `grok_api` | `GROK_API_KEY` | `https://api.x.ai/v1` |
| `openai` | `OPENAI_API_KEY` | `https://api.openai.com/v1` |
| `gemini` | `GEMINI_API_KEY` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `anthropic` | `ANTHROPIC_API_KEY` | Anthropic's own endpoint |
| `grok_cli` | none | local `grok` command |

The script never falls back from one backend to another. If the chosen backend fails, it prints a clear error so you can fix the key, the model name, or the CLI login.

## Partial updates

A model is scored when its record is in `results.json`. The next run sends only keys that are missing. Each request contains the instructions, the current JSON, and the new transcripts. Older transcripts stay on disk. The script merges the reply by key. A model left out of the reply stays in the file. A reply that drops a new model is sent back once. `--force` clears the conversation and `results.json`.

The script reads `evaluation-<model>.json`. It does not read markdown transcripts. It rewrites `evaluation-<model>.md` and `evaluation.json` whenever results are published: after each batch, and when every model is already scored.

`usage` in that JSON is the judge API cost for this scenario: `requests`, `prompt_tokens`, `completion_tokens`, and `total_tokens`. A later run that scores only new models adds to those numbers. `--force` starts them over. A backend that does not report usage leaves the field out. The counts are not sent back to the judge.

Hand transcripts that used to be named `grok.md` are now `evaluation-grok-4.3.md`. Two of them are in the repo:

- `results/react components/count/evaluation-grok-4.3.md`
- `results/function/fetch weather/evaluation-grok-4.3.md`

Those folders have no `evaluation-grok-4.3.json`. The next `evaluate.py` run that scores them with `grok-4.3` will replace that markdown with the new conversation.
