# Data and Behavior

This document describes the data shapes, keys, rules, and behavior of the LM Benchmark application. It is the source of truth for how the app stores and uses data.

The app tests local models in LM Studio. A scenario is a set of questions plus optional settings. The user runs a benchmark to produce a result for a scenario and model. The user can then run an evaluation that scores those results with a cloud judge. The goal is to compare models on the same scenario and capture useful metrics.

## Keys and identity

- **Scenario id**: The relative folder path under `scenarios/` with forward slashes (for example `function/fetch weather`). This is the category path. It is the stable business key for a scenario. The app keeps one live document per scenario id.
- **Model key**: The unique string LM Studio uses for a model. It is the business key for a model.
- **Result identity**: Scenario id + model key. There is at most one live result for each pair.
- **Evaluation identity**: Scenario id + judge model id (and provider). There is at most one live evaluation for each pair. An evaluation stores the list of result keys it scored.
- **Inference override identity**: Scenario id + model key. There is at most one override document for each pair.

Document `_id` values are UUIDs used for internal lookup. Business keys above are what the app and UI use to find the current live data.

## Collections and documents

### Scenarios

One document per scenario id. The document holds:

- scenario id (category path)
- name and description
- questions (array of strings)
- system prompt (or a flag that there is none)
- context size override (optional integer; applies to every model for this scenario unless a per-model inference override sets a different context length)
- status fields the UI needs (for example whether results exist)
- created and updated timestamps
- soft-delete mark (`deleted_at`) when the user deletes the scenario

The scenario document is the source of truth for the questions, name, description, system prompt, and context size. Question files on disk are only used by the one-time import. The running app reads and writes the scenario document.

### Models

One document per model key. Fields include the key, display name, architecture, parameter count, quant, size, publisher, and an `active` flag. The models collection is not versioned. A model that leaves LM Studio is marked inactive. Nothing is deleted until a purge finds that no result, evaluation, or stats row still references the key. An active model stays.

### Results

One live document per scenario id + model key. The document is a snapshot of one benchmark run. It always stores:

- scenario id
- model key and the model snapshot (name, context length used, etc.)
- the exact inference settings that were used
- the questions that were asked
- the system prompt that was used
- the transcript (turns)
- metrics (tokens per second overall and per question, total elapsed time, prompt tokens, completion tokens, context length used, time to first token when available, peak RAM, RAM spill flag)
- created timestamp

Re-running the benchmark for the same pair replaces this document. The previous evaluation that pointed at it is deleted.

### Evaluations

One live document per scenario id + judge. The document stores:

- scenario id
- judge model id and provider
- the list of result identities (scenario + model key) that were scored
- the scores, ranks, and judge conversation
- metrics (number of models scored)
- created / updated timestamps

The evaluation is incremental by default. It keeps previously scored models and only sends missing or changed results to the judge. A “re-evaluate all” action starts a completely fresh evaluation for that scenario and judge.

### Inference overrides

A separate collection keyed by scenario id + model key. Each document stores the override values the user set for that pair. If no document exists, the app uses the live LM Studio settings for the model (or the app-wide defaults when LM Studio does not provide values).

Changing or deleting an override hard-deletes the result and evaluation for that scenario + model pair.

### Other collections

Jobs are ephemeral status records for live runs. Events and notifications support the console. Meta holds small application facts such as the last models refresh time. Settings holds appearance, language, console options, evaluation provider and limits, API keys, LM Studio address, the app-wide default inference values, and the retention period for soft-deleted scenarios.

## Behavior rules

### Scenarios

- There is exactly one live document per scenario id. Edits always update that document in place.
- Changing the questions or the system prompt hard-deletes every result and evaluation for that scenario.
- The context size on the scenario applies to every model for that scenario unless a per-model inference override sets a different context length. The two settings are independent.
- Deleting a scenario marks it with `deleted_at`. Results and evaluations for that scenario are hard-deleted immediately. A later purge (or the remove-all-marked action in Settings) permanently removes the soft-deleted scenario.
- The user can create a similar scenario under a different id if they want to keep both. There is no copy-scenario action.

### Benchmark

- The UI offers four modes that act as filters: All, Selection, Modified, Missing.
- The service receives the resolved list of scenario ids and model keys. It does not interpret modes.
- For each selected scenario + model pair the service loads the model, applies the inference settings (override if present, otherwise LM Studio or defaults), asks the questions, and replaces any existing result for that pair.
- The result document records the exact inference settings that were used.
- If the scenario has a context size and the model override does not set one, the scenario context size is used.
- A failed unit leaves the previous result in place.
- Empty scenario selection means every scenario that is not marked for deletion. Empty model selection means every active model.
- A long-running process (models refresh, benchmark, evaluate) acquires a global lock. While the lock is held, no other long-running process can start. The lock is released when the process finishes, fails, or is cancelled. Scenario saves, deletes, and the settings a run reads are refused until it finishes. Appearance, language, and the console stay available.

### Evaluation

- The user selects scenarios and optionally models. The service evaluates every live result for the selected scenarios (or for the checked models).
- Evaluation is incremental. Previously scored models are kept. Only missing or changed results are sent to the judge.
- The evaluation document stores the exact list of result keys it scored.
- A “re-evaluate all” action discards the previous evaluation for that scenario + judge and starts a fresh one.
- Different judges are allowed. Each judge has its own evaluation document per scenario.
- A model with no result for the scenario is skipped.
- A batch is written only after it succeeds. The score table carries the same result links.

### Inference settings

- Inference overrides are per scenario + model and live in their own collection.
- The dedicated Inference settings view lets the user search for a scenario and a model, edit the values, and see a list of existing overrides.
- Values are auto-saved.
- Each control shows the stored override (if any) and the current LM Studio value. A refresh icon resets one value to the LM Studio value (or the app default).
- Changing or deleting an override hard-deletes the result and evaluation for that scenario + model.
- The scenario detail and edit views do not show general inference settings. They only show the scenario-level context size.

### Models

- Updating models from LM Studio marks listed models active and missing models inactive.
- Inactive models and their data are hidden by default in the UI. Some views may later offer an option to show them.
- An inactive model is permanently removed only when no result, evaluation, or stats row still references its key.

### Deletion

- Results and evaluations are always hard-deleted. There is no soft-delete for them.
- Changing questions, the system prompt, or an inference override hard-deletes the affected results and evaluations.
- Manually deleting a result hard-deletes that result and its evaluation.
- Manually deleting an evaluation hard-deletes only the evaluation.
- Scenarios use soft-delete (`deleted_at`) so the user can later restore them. The Settings page has an action that permanently removes all soft-deleted scenarios. Soft-deleted scenarios are retained for the period saved in Settings (seeded at 365 days) or until the user runs a purge.

### Status and UI support

Services return enough status for the UI to show badges and drive the mode filters:

- whether a scenario + model has a result
- whether a scenario has an evaluation
- whether an inference override exists and differs from the last result (Modified)
- last benchmark time and last evaluation time
- counts (models with results, models with evaluations)

### Metrics

Every result stores:

- overall tokens per second and per-question tokens per second
- total elapsed time
- prompt tokens and completion tokens
- context length used
- time to first token (when available)
- peak RAM and whether the model spilled to system RAM

Every evaluation stores:

- correctness and quality scores
- rank within the scenario
- judge model and provider
- number of models scored

Scenario or small stats documents store:

- last benchmark time
- last evaluation time
- count of models with results
- count of models with evaluations

These numbers let the UI show status, badges, and simple insights.

### Pins

Pins store business keys (scenario id + model key, or scenario id + judge). They do not store document ids. A pin is removed if the underlying result or evaluation is deleted.

### Import

The import command copies records from the `scenarios/`, `results/`, and `archive/` folders into MongoDB. It does not replace existing documents. After import, the running app uses only the database. The folders remain on disk as a backup.

## Summary of the data flow

```
scenario (one document per id)
    │
    ├── inference override (optional, per model)
    │
    ├── result (scenario + model)          ← replaced on re-benchmark
    │       │
    │       └── evaluation (scenario + judge)  ← incremental; stores result keys
    │
    └── context size (on scenario, applies unless overridden)
```

Changing questions or the system prompt clears every result and evaluation for the scenario. Changing an inference override clears only the result and evaluation for that model. Re-running a benchmark or evaluation replaces only the selected pairs. Everything else stays.
