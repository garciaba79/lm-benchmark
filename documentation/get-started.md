# Usage

How to set up a run, how the question folders and saved answers are laid out, and which files you can edit by hand. The project introduction is the root [README](../README.md).

## Setup

- Python 3.14. `benchmark/config.py` exits on import if the interpreter is older.
- LM Studio, with the local server running. The default address is `http://localhost:1234`.
- `requests` and `psutil`. The RAM readings use `psutil`.

Python scripts and plugins live in `benchmark/`. Run the commands below from the repository root. `scenarios/`, `results/`, `archive/`, `meta/`, and `documentation/` stay at the root. `benchmark/config.py` resolves those folders from the repository root.

```bash
pip install -r benchmark/requirements.txt
```

Copy `.env.example` to `.env` when you want cloud scores. Public settings stay in `benchmark/config.py`. The default backend reads `GROK_API_KEY` only. `evaluate.py` reads that `.env` from the repository root.

## First run

1. Start the LM Studio server.
2. Edit `benchmark/config.py` if you need a different base URL, token, or helper model.
3. Run `python benchmark/models.py`. That replaces `scenarios/models.json` with the LLMs currently installed. Edit that file if you want a smaller set. Those edits last until the next `models.py` run.
4. Run `python benchmark/scenarios.py`.
5. Set the mode for each set of questions in `scenarios/scenarios.json`. A new one starts as `update`. Later scans keep the mode you set.
6. Run `python benchmark/run.py`.
7. Rank the finished runs with `python benchmark/evaluate.py`.

`models.py`, `scenarios.py`, and `run.py` take no flags. `run.py` follows `DRY_RUN`, `FORCE_MODE`, and `BASE_URL` in `benchmark/config.py`. `evaluate.py` accepts `--scenario`, `--force`, `--dry-run`, and `--batch-size`.

## Commands

| Command | What it does |
| --- | --- |
| `python benchmark/models.py` | Writes `scenarios/models.json` from the LLMs installed in LM Studio. No flags. |
| `python benchmark/scenarios.py` | Rebuilds the list of question folders and keeps each mode. No flags. |
| `python benchmark/run.py` | Loads each model, asks the questions, and saves the answers. No flags. `DRY_RUN`, `FORCE_MODE`, and `BASE_URL` are in `benchmark/config.py`. |
| `pnpm benchmark` | Same pass as `run.py`, stored in MongoDB. Pass flags on the command (`pnpm benchmark --dry-run --scenario "bug/cam parsing"`). |
| `python benchmark/evaluate.py` | Sends the saved answers to a cloud model and writes the scores. Flags: `--scenario`, `--force`, `--dry-run`, `--batch-size`. |
| `pnpm evaluate` | Same score run as `evaluate.py`, stored in MongoDB. Pass flags on the command (`pnpm evaluate --dry-run`). Backends are `grok_api`, `openai`, `gemini`, and `anthropic`. A batch is written only after it succeeds. |
| `python benchmark/clean.py` | Archives models you have removed, then can delete those saved runs. Words: `archive`, `clean`, `results`, `stats`. No words uses the defaults in `benchmark/config.py`. |

The Node scripts in `package.json` are `pnpm models`, `pnpm scenarios`, `pnpm benchmark`, `pnpm evaluate`, and `pnpm import-data`. They follow the same workflow as the Python scripts. MongoDB is the source of truth for those commands. A missing document is missing. `pnpm import-data` inserts the files under `scenarios/`, `results/`, and `archive/` as dated versions and does not replace documents already in the database. `scenarios/` and `results/` stay on disk. This repo uses pnpm 12.25.1. `pnpm-workspace.yaml` allows the `esbuild` install script, which `tsx` needs. Modern pnpm forwards arguments directly; do not use the extra `--` separator when calling the package scripts. A bare `--` is handed to `tsx`, which exits with `Unknown option: --` before `.env` is applied.

`pnpm benchmark` and `pnpm evaluate` are stricter than the Python scripts in a few places. Ctrl-C finishes the current unit, unloads a loaded model, and exits 130. A second process for that same command exits while one is already running. An existing JSON file that cannot be parsed is left in place. A chat reply that is missing or not text fails that benchmark unit and does not replace the transcript. An empty string from the model is still a successful turn. Whole numbers in Node JSON are written as integers.

```bash
pnpm models --dry-run
pnpm scenarios --dry-run
pnpm benchmark --dry-run --scenario "bug/cam parsing"
pnpm evaluate --scenario "function/fetch weather"
```

## Configuration

All shared settings live in `benchmark/config.py`.

### Connection

```python
BASE_URL = "http://localhost:1234"
API_TOKEN = ""
HELPER_MODEL = "lfm2.5-1.2b-instruct"
```

- `BASE_URL` — LM Studio server address
- `API_TOKEN` — optional bearer token
- `HELPER_MODEL` — optional helper model used for short summaries. Its text is written to `info.md` only. `stats.md` and `scenarios.md` stay generated from the recorded numbers. The current setting is `lfm2.5-1.2b-instruct`.

### Paths

| Variable | Default | Purpose |
|----------|---------|---------|
| `SCENARIOS_DIR` | `scenarios` | Root folder for all tests |
| `RESULTS_DIR` | `results` | Root folder for all results |
| `ARCHIVE_DIR` | `archive` | Root folder for dated archives |
| `MODELS_PATH` | `scenarios/models.json` | Active list of models to test |
| `SCENARIOS_JSON` | `scenarios/scenarios.json` | Scenario list with status and mode |
| `ROOT_STATS_JSON` | `results/stats.json` | System-wide model stats |
| `INFERENCE_PATH` | `scenarios/inference.json` | Lowest-precedence inference settings |
| `SYSTEM_PROMPT_PATH` | `scenarios/system.md` | Lowest-precedence system prompt |

### Run settings

| Variable | Default | Purpose |
|----------|---------|---------|
| `DRY_RUN` | `False` | Print what would run without loading models |
| `FORCE_MODE` | `None` | Override every scenario’s mode |
| `USE_CUSTOM_INFER` | `True` | When `True`, send settings from inference.json |
| `CHAT_TIMEOUT` | `900` | Seconds to wait for a single response |
| `INSTALLED_RAM_GB` | `32` | Used to calculate the spill threshold |
| `INSTALLED_VRAM_GB` | `16` | Reference only |
| `RAM_SPILL_THRESHOLD_PERCENT` | `25` | If RAM rises by this percent of installed RAM during a model, set `used_ram: true` |

### Clean settings

These are the defaults used by `clean.py` when you run it with no arguments.

| Variable | Default | Purpose |
|-----------|--------|---------|
| `ARCHIVE` | `True` | Copy data for removed models into a dated archive |
| `CLEAN`   | `True` | Clean both results and stats |
| `RESULTS` | `True` | Remove conversation files for removed models |
| `STATS`   | `True` | Strip removed models from stats and model lists |

## Modes

Modes are set per set of questions in `scenarios/scenarios.json`. `FORCE_MODE` in `benchmark/config.py` overrides every one of them when it is set.

| Mode | Behavior |
|------|----------|
| `none` | Skip |
| `update` | Write a result file only when that model does not already have one |
| `refresh` | Rerun every model on the active list. Overwrites those result files. Leaves every other result alone |

A new set of questions gets `update`.

## Scenario folder

Each scenario is a folder under `scenarios/` (nested group folders are allowed). Minimum required files:

- `test.json` — name, description, optional `system_prompt` flag
- `question1.md` — first question (add `question2.md`, `question3.md`, … as needed)

Optional:

- `system.md` — system prompt for this scenario (highest precedence)
- `inference.json` — inference settings for this scenario (highest precedence)

## System prompt and inference precedence

The runner looks for `system.md` and `inference.json` in this order (highest first):

1. The scenario folder itself (`scenarios/function/test1/system.md`)
2. Each parent group folder (`scenarios/function/system.md`)
3. The scenarios root (`scenarios/system.md`)

`test.json` can still set `"system_prompt": false` or supply an inline `"system"` string. That inline string wins. Otherwise a `system` string inside the winning `inference.json` is used, and then `system.md`.

If `USE_CUSTOM_INFER` is `False`, LM Studio defaults are used and no inference file is read. The chat request forwards `temperature`, `top_p`, `top_k`, `repeat_penalty`, and `reasoning_effort` when they are set. The nearest inference file replaces the ones above it. The files are not merged field by field.

## Active list and historic record

`scenarios/models.json` is the active list: the models to test now. Only `models.py` replaces it. `run.py` reads it and does not rewrite it.

`results/<scenario>/models.json` is the historic record for that set of questions. A successful test updates the matching model key and leaves the other models in the file. A result folder can hold models that are no longer on the active list. `clean.py` archives those models and removes them from the live results.

## Results folder

For every scenario the runner creates a matching folder under `results/`.

| File | Purpose |
|------|---------|
| `<model>.md` | Full conversation for that model. The system prompt is not repeated here |
| `<model>.json` | Same conversation for reconstruction. `system_prompt` and `context_length` are fields on the object. The system prompt is not a message |
| `models.json` | Historic models tested on this scenario, one record per model key |
| `test.md` | Overview. The evaluation status section is kept when the runner rewrites the file |
| `stats.md` | Statistics table generated from `stats.json` |
| `stats.json` | Raw numbers, one record per model key |
| `results.json` | Score table written by `evaluate.py` |
| `results.md` | Readable table written from `results.json`. The runner creates the markdown only when it is missing |
| `evaluation-<model>.json` | Evaluation conversation, scored model keys, and judge API usage |
| `evaluation-<model>.md` | Readable copy of that conversation |
| `evaluation.json` | Index of the `evaluation-<model>.json` files in this folder. Each entry has `model`, `file`, and `updated` (the file's modification time) |
| `info.md` | Helper-model prose for this scenario |

A scenario is complete when every key in `scenarios/models.json` has a `<model>.md` file here. Those `<model>.md` and `<model>.json` names come from that key through `safe_filename`: any other character becomes a hyphen, and the name stops at 100 characters. Extra files, including `evaluation-<model>.md`, are not counted. Historic models that are no longer on the active list can remain in these files. `run.py` updates the key it just tested and does not remove the others. A failed test does not replace a previous good record.

Root stats in `results/stats.json` and `results/stats.md` are rebuilt from the scenario stats after a run that finishes at least one test. A run with nothing to do leaves them alone. `overall_seconds` is the wall-clock time of that run. Each model's `total_seconds` is the sum of its scenario records.

## Context length

On load, `run.py` asks LM Studio to echo the load config (`POST /api/v1/models/load` with `echo_load_config`). The context written on the transcript is chosen in this order:

1. `load_config.context_length` from that response, which is the context the loaded model is actually using
2. `context_length` in the winning `inference.json`
3. `DEFAULT_CONTEXT_LENGTH` in `benchmark/config.py` (16384)

The percent on a chat stats line is `total_tokens` from that reply divided by this context length. It is how full the window is after the reply. It is not a separate field from LM Studio. `GET /api/v1/models` also reports `loaded_instances[].config.context_length` for models that are already loaded. The runner uses the load response, because that is the context it just requested.

## Hardware and spill detection

At the start of a run the script records current RAM usage (via `psutil`). A run that is not a dry run also writes a machine snapshot to `meta/hardware.json`. That folder is gitignored. While each model is running it tracks peak RAM. If the increase exceeds `RAM_SPILL_THRESHOLD_PERCENT` of `INSTALLED_RAM_GB`, the model’s entry in the root stats is marked `"used_ram": true`.

This is a simple heuristic. It works best when you do not load other large processes during the test run. If `psutil` is not installed the check is skipped.

## Unloading models

Before any load the script lists currently loaded models via the LM Studio API and unloads them so the test model gets a clean VRAM state. Each model is also unloaded after its own scenarios finish.

## Adding a new scenario

1. Create a folder under `scenarios/` (spaces, dashes, or underscores are fine; nested groups are allowed).
2. Add `test.json` and at least `question1.md`.
3. Optionally add `system.md` or `inference.json` at any level.
4. Run `python benchmark/scenarios.py`.
5. Set the mode in `scenarios/scenarios.json` and run `python benchmark/run.py`.

## Cleaning and archiving

`clean.py` does not run `models.py`. It reads the active list you already have. If that file is missing or has no model keys, it stops and leaves the results alone.

```bash
python benchmark/clean.py                 # defaults in benchmark/config.py: archive, then clean
python benchmark/clean.py archive         # copy removed-model data only
python benchmark/clean.py clean           # archive, then remove result files and update stats
python benchmark/clean.py results         # archive, then remove the conversation files
python benchmark/clean.py stats           # archive, then update stats and model lists
```

A command that removes live records archives first. Passing a word turns on only that action, and the removal actions still archive before they delete.

- **archive** — copies `<model>.md` and `<model>.json` for models that are in a scenario's historic `models.json` but not on the active list. It upserts those keys into the archive `models.json` and `stats.json`, and into the archive root stats. It also copies `info.md`, `results.md`, `results.json`, `evaluation.json`, `evaluation-<model>.json`, and `evaluation-<model>.md` into that archive folder. A second run on the same day updates those keys instead of replacing the archive files. Live files stay.
- **results** — archives first, then deletes those `<model>.md` and `<model>.json` files from the live folder.
- **stats** — archives first, then removes those keys from the live `models.json`, `stats.json`, `stats.md`, `test.md`, and the root stats. The tables are rebuilt from the records that remain. The evaluation status section in `test.md` is kept.

`info.md`, `results.md`, `results.json`, `evaluation.json`, `evaluation-<model>.json`, and `evaluation-<model>.md` stay in the live folder because they describe the scenario, not one model. Their copies in the archive keep the text from the day you archived. Empty result folders are left in place. A markdown file whose key is not in that scenario's `models.json` is left alone.

## Files you can edit by hand

| File | What is safe | What the scripts do |
|------|----------------|---------------------|
| `scenarios/models.json` | Add or remove models you want tested | `models.py` replaces the whole file from LM Studio. `run.py` and `clean.py` only read it |
| `scenarios/scenarios.json` | Change `mode` | A scan refreshes name, status, and `last_run`, and keeps `mode` |
| `results/<scenario>/<model>.md` | Delete a transcript to make update mode run that model again | Refresh overwrites that model's file. Other models are not deleted |
| `results/<scenario>/<model>.json` | Same conversation, plus `system_prompt` and `context_length` | Written beside the markdown on a successful test. Delete it with the markdown if you want update mode to run that model again |
| `results/<scenario>/models.json` | Remove a historic model record | A successful test updates that key. A missing record is added back when the transcript exists and the model is on the active list |
| `results/<scenario>/stats.json` | Edit a model's numbers | The next successful test of that key replaces its record. Other keys stay |
| `results/stats.json` | Short-lived notes only | The next run that finishes a test rebuilds this file from the scenario stats |
| `test.md` evaluation section | Edit the status text | `run.py` keeps the section. `evaluate.py` replaces it |
| `results.json` | Edit until the next evaluation | `evaluate.py` merges new scores into it. `--force` replaces it |
| `results.md` | Edit until the next evaluation | `evaluate.py` rewrites it from `results.json` |
| `info.md` | Optional notes | Replaced when the helper model returns a summary |

Question files must be numbered without gaps (`question1.md`, `question2.md`, …). The loader stops at the first missing number.
