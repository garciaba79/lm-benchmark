# Data and Behavior

This document is the source of truth for how LM Benchmark stores and uses data. The UI is described in [user-interface.md](user-interface.md). Collection names and indexes are in [mongodb.md](mongodb.md).

The app tests local models in LM Studio. A scenario is a set of questions plus optional settings. A benchmark produces one result for a scenario and a model. An evaluation scores results with an evaluation model. That model can be a cloud model or a model in LM Studio. The goal is to compare models on the same scenario.

Benchmark and evaluation are different actions. A benchmark writes results. An evaluation writes scores. One action does not follow the other action's rules.

## Keys and identity

- **Scenario id**: The business key `category/name`. Both parts are lowercased, repeated spaces are collapsed, and slashes are removed from each part, so the key has one slash. Example: `agentic/expense builder`. A scenario that still comes from a question folder uses that folder path until the user changes the category or name. The page route uses the document UUID, not this key. One live document per key. The Results pair route is `/results/scenarios/{scenarioId}/models/{modelId}` and uses those document UUIDs.
- **Model key**: The unique string LM Studio uses for a model.
- **Result**: Scenario id + model key. One live document. The document's `created` time identifies that run.
- **Evaluation**: Scenario id + evaluation provider + evaluation model id. One live conversation.
- **Score table**: The same identity as the evaluation. One live table, stored in its own collection. It is not a second copy of the conversation.
- **Inference override**: Scenario id + model key. One document. It stores only values that differ from the current LM Studio values. No document exists until the user sets one.
- **Pin**: A kind plus the business keys for that kind. Pins do not store document `_id` values.

Document `_id` values are UUIDs. The app finds live data by the business keys above.

A score or evaluation covers a model only when its result link matches that result's scenario id, model key, and `created` time. A replaced result has a new `created` time, so it is no longer covered.

## Collections

### Scenarios

One document per scenario id. It holds the id, name, description, category, questions, system prompt, an optional context size, and `deleted_at` when the user marks it inactive. `active: false` is set at the same time. A missing `active` with no `deleted_at` means active. It does not hold general inference settings. Category is a field used for the business key and for later grouping. It is not its own collection.

The running app reads and writes this document. It does not write the question folder. The user can add a scenario from the Scenarios page. That document has `origin: "editor"` and no folder. `pnpm scenarios` updates a folder document from the question folders. After the user changes the category or name, the folder field keeps the original folder and a later `pnpm scenarios` still updates the questions, system prompt, context size, and description from that folder. It does not overwrite the business key, the name, or the category. Import inserts the document when the id is missing. The editor updates the document in place. Whichever of those the user runs last is the stored document. Import does not replace an id that is already stored.

### Models

One document per model key. The collection is not versioned. A model LM Studio lists is `active: true`. A model that leaves is `active: false`. Inactive models stay while any associated data still references the key. A models refresh marks missing models inactive and removes model pins whose key is not in the active list. It does not delete model documents. The cleanup pass removes an inactive model that has no results, score rows, evaluation links, stats rows, inference overrides, or pins.

`params` is the parameter label from LM Studio, such as `8B`, `35B-A3B`, or `64x1.4B`. `params_number` is the total parameter count, stored as an integer. The display name is read first. Active markers such as A2B, A3B, and A4B are not totals. `LFM2.5 24B A2B` is 24000000000 even when the label is `64x1.4B`. An expert pattern is used only when the name and the label have no plain size. The Models list and Update models show that count in Total as a short label such as 24B or 350M. The Models list can also limit rows by that count: 4B is 0 up to 5000000000, 8B is 5000000000 up to 9000000000, 14B is 9000000000 up to 15000000000, and 15B+ is 15000000000 and greater. The top of each range except 15B+ is excluded. The control starts locked to one range. Unlocking it allows several ranges together. Locking again keeps the range chosen last. When none are selected, every count is shown. Params stays the raw label. Both columns sort by `params_number`, then by file size. The list starts at the largest total, then the largest file. A models refresh orders the saved list by that same count, then by name, then by file size. The settings suggestion for a largest or smallest LM Studio model uses it too. Result snapshots and historic model lists store the count. The Params label shown in the table does not.

### Results

One live document per scenario id + model key. It stores the model snapshot, the inference settings that were actually sent, the questions, the system prompt, the transcript, and the time the run finished. Each turn keeps the stats line the benchmark already records: tokens per second, completion tokens, seconds, and context percent.

A successful re-run replaces that document. The previous document is removed only after the new one is stored. A failed unit keeps the previous result and does not change the evaluation or the score table.

### Evaluations and scores

The evaluation collection stores the conversation with the evaluation model, token usage for that conversation, and the result links it scored.

The scores collection stores the score table: summary, takeaways, practical, notes, and one row per model. A row has the model key, `avg_tps`, correctness, quality, task understanding, instruction following, usefulness, faithfulness, pros, cons, and notes. `avg_tps` is taken from the stored result stats after the reply. The table does not store a separate rank.

These two collections stay separate. A benchmark does not merge them.

### Stats

Stats stay in the stats collection. A scenario stats document holds each model's `avg_tps`, total seconds, question times, and context. A root stats document holds each model's `avg_tps`, total seconds, peak RAM, and whether the model spilled to system RAM. The app reads the newest document for a scope. This pass does not add metric fields and does not add a new stats collection.

### Inference overrides

A separate collection keyed by scenario id + model key. The document holds only the fields the user set to a value different from LM Studio. The field names come from LM Studio for that model. They are not a fixed list.

### Pins

One collection. Each document is one pin: a kind (`result`, `evaluation`, `model`, or `scenario`), the business keys for that kind, an optional scroll position, and an order. The app keeps at most ten pins of each kind. The bar and the hook are shared. The view supplies the keys, the label, and what a click does. The bar shows only pins whose item is in the current filtered rows, and only when that item is active. An inactive model or scenario cannot be pinned. Marking it inactive removes its pin. Data views keep pins. Action views do not, unless one is given pins later. Detail views do not pin. The Models data view pins models. A pin opens the model detail page. The list has a pin column before Details. That button pins or unpins the row and does not open the side panel.

### Other collections

Jobs are status records for live runs. Events and notifications support the console. Meta holds small facts such as the last models refresh. One meta document named `schema` holds the schema version, the app version from the root `package.json`, and the last export timestamp. The document is created when it is missing. Schema version starts at `1`. Settings holds appearance, language, console options, the evaluation provider and model, API keys, the LM Studio address and token, benchmark numbers (including the default context length and Show dry run), the summary model, the default system prompt, and the retention period for deleted scenarios. The summary model is saved. No service uses it. Batch size is a whole number from 1 to 100. Evaluation timeout and chat timeout are whole seconds from 1 to 3600. Max tokens is a whole number from 1 to 128000. Console options live on that settings document. `heightPx` is the console log height. The default is 280, which is also the minimum. The stored maximum is 1800. The Settings page does not show this field. Dragging the open console saves it. A page-height clamp can show a smaller height without changing the saved value. `progressHoldSeconds` is how long the last job progress line stays in the console header. It is a whole number of seconds from 30 to 3600. The default is 300. `messenger` turns the console delivery path on or off and defaults to on. The timer fields are `healthSeconds` (5 to 120, default 20), `notificationSeconds` (1 to 60, default 3), `jobCheckSeconds` (1 to 30, default 1), `jobWaitMs` (250 to 5000, default 500), and `logCheckMs` (200 to 5000, default 500). A missing value is filled from the default on read. A blank or out-of-range write is rejected.

## Behavior rules

### Scenarios

- Edits update the one live document. The editor saves when the user leaves the page, not on each field.
- Changing the questions, the system prompt, or the context size hard-deletes every result, evaluation, score, scenario stats document, and pin for that scenario, and drops that scenario from the root stats. Inference overrides stay. The edit page asks before that save. Staying writes nothing.
- Changing the name, description, or category does not clear those documents. Changing the category or name updates the business key and every document that stores it: results, evaluations, scores, stats, inference overrides, jobs, pins, and the scenario ids inside root stats.
- Deleting a scenario sets `deleted_at` and `active: false`, and hard-deletes every associated document: results, evaluations, scores, scenario stats, inference overrides, and pins. This includes data for inactive models. Restore sets `active: true`, clears `deleted_at`, and does not bring the associated data back. The Scenarios list can show inactive scenarios and restore them. An inactive scenario can be opened read-only. Its edit route fails.
- There is no copy-scenario action. New scenarios come from the add page, `pnpm scenarios`, or import. A blank name or category is not stored.
- The settings document stores one default system prompt. A scenario created on the add page receives a copy of that prompt. The user can then edit, clear, or replace it on that scenario. Changing the default later does not change any existing scenario and does not wipe any data. `pnpm scenarios` still writes a folder’s nearest `system.md` into the scenario document.
- The scenario list counts results for active models only. The cell is that count over the number of active models. Evaluation is completed when every active model is named by the Settings evaluation model's score table or evaluation record, partial when some are, and unstarted when none are or there are no active models. A model counts when its key is on a score row or in `evaluated_keys`. A missing result link does not hide that evaluation. Questions is the length of the scenario's question list. The list keeps the highlighted row and the column sort for the visit. A row click only highlights that row. A category control filters the rows. The pin bar follows that filtered list.
- The add and edit pages are removed from the browser history stack when the user leaves them. Add's Delete asks for confirmation only when the draft has at least one question.

### Benchmark

The Benchmark page chooses Missing or All. The choice is not stored. Missing is the service action run. All is the service action update.

- **Run** fills missing results for the selection. A pair that already has a result is skipped. A result counts when a result document exists for that scenario and model.
- **Update** replaces the result for every selected pair, including pairs that already have a result.

An empty scenario list means every scenario that is not marked for deletion. An empty model list means every active model. The service receives those lists and the action. It does not interpret a mode name.

For each pair the service loads the model, resolves inference, asks the questions, and on success replaces the result. It then clears that model from the scenario's evaluation and score table. Other models in that evaluation stay. The next evaluation Run sends this model again.

A failed unit keeps the previous result, the evaluation, and the score table. Results already stored for earlier pairs in the same run stay stored.

A run with nothing to ask says so in one line. It does not call LM Studio, and it does not scan `data/scenarios/` or rewrite the catalog. The benchmark stores a result in MongoDB. It does not write `data/results/`.

### Evaluation

The Evaluate page uses the same two action names.

- **Run** is incremental. For the selection, it scores models that have a live result and are not already covered. A model is covered when its key is on that evaluation model's score table or in `evaluated_keys`. A result link for an older result does not count. A missing result link does not hide the key. Covered models stay as they are.
- **Update** discards the evaluation and the score table for the selected scenarios and the chosen evaluation model, then scores the selection from scratch.

An empty selection means every scenario that is not marked for deletion, and every active model that has a result for those scenarios. On the Evaluate page, no checks on a side still means every eligible row on that side. Checks send only the checked rows that search and the status filter are showing. When checks exist and none of those rows are showing, the page does not start the run. A model with no result is skipped. A batch is written only after it succeeds. The score table stores the same result links as the evaluation.

Each evaluation model has its own evaluation and score table per scenario. The provider can be a cloud provider or LM Studio.

The Evaluations list is one row per stored score table for the selected evaluation model. Inactive scenarios are left out, and a scenario with no score table for that pair is left out. Status is completed, partial, or unstarted for the active models that have a result for that scenario. A model counts when its key is on that score table or in `evaluated_keys`. Models is that count over the number of active models that answered. When none have a result, the status is unstarted. Top score is the highest correctness on the table.

The shell default is Run. `--force` is Update.

### Inference

The Inference settings page is the only place that edits per-model overrides. The scenario page edits only the scenario context size.

When the form opens it reads `GET /api/v0/models/{id}` for that model, then the override document if one exists. It does not write a document on open. A loaded model supplies its context length. Sampler fields stay empty because that response does not include them. A field with no stored value is not overridden. A stored value that differs from the value read from LM Studio is overridden, and that control shows a reset icon.

The user edits a value and the view saves. The document stores only overridden fields. Resetting a field removes that field. When no overridden fields remain, the document is deleted. There is no confirmation dialog. The page states that adding, changing, or removing an override hard-deletes the result for that pair and clears that model's evaluation coverage.

On a benchmark turn the app sends only Temperature, Top p, and Min p when the user set them for that pair. Other chat fields stay unset. Context length is the only load field this page stores. It is sent on the model load when the user set it, and otherwise follows the order below.

Context length is chosen in this order:

1. The scenario + model override, when it sets context length.
2. The scenario context size, when it is set.
3. The default context length in Settings, when it is set.
4. Otherwise the app does not send a context length, and LM Studio uses the value set there.

The scenario context size applies to every model for that scenario until a pair override sets a different context length. Editing one does not change the other document.

### Operational prompts

These short prompts live in code. They are not stored in the database and have no UI.

- `evalBatchPrompt` in `backend/services/config.ts` — sent with each evaluation batch. Tells the model to score the new transcripts and return the full JSON object.
- `repairMessage` in `backend/services/evaluate/prompt.ts` — sent when an evaluation reply cannot be saved. Asks the model to return valid JSON that includes the required keys.

### Models

Views other than Models show active models and their data only. The Models page can show inactive models. The Scenarios page can show inactive scenarios. Those filters are separate. The Inference settings list shows saved settings for active scenarios and active models.

Inactive models are not removed when a scenario is removed. The cleanup pass, and the Remove inactive models action on Settings, remove an inactive model only when nothing still references its key.

### Deletion and retention

Results, evaluations, and scores are hard-deleted. They do not use `deleted_at`.

Scenarios use `deleted_at` until they are removed. Settings stores the retention in whole days. `0` keeps deleted scenarios until the user removes them. A positive number is the age after which the cleanup pass removes those scenarios. The pass starts once, five minutes after the API process starts. It does not repeat until the API starts again. The Settings page can remove every marked scenario, and it can remove inactive models that nothing references. Those two actions do not ask for confirmation. The page does not have a separate button for expired scenarios only. Deleting a result removes that result's evaluation coverage and stats. Deleting an evaluation leaves the results.

### Lock

Models refresh, scenario sync, benchmark, evaluation, and import take the global lock. While it is held, another long-running process cannot start. Pages can still be read. Controls that write scenarios, results, evaluations, scores, inference overrides, or the settings a run reads are disabled, and the services refuse those writes. The lock is released when the process finishes, fails, or is cancelled.

The messenger service switch does not take that lock. While the messenger is off, the UI disables the same action and write controls, keeps pages readable, and leaves terminal shells free to run a job. A job that is already running may finish.

### Import

`pnpm import-data` inserts documents from `data/scenarios/` and `data/results/`. It does not replace a document that is already stored. The folders stay on disk as a backup. `data/results/` has one result per scenario and model. When an imported evaluation or score table has no provider, import stores `grok_api`. When it has no model, import stores `grok-4.3`. That pair is a stand-in for the reports that were imported with Grok. Remove it when the developer approves a real provider on those files.

`pnpm import-data --json <path>` reads a benchmark export. Import reads the metadata first, records and checks the schema version, and does not migrate documents. A schema version this app does not read stops the import. A document already stored is left as it is.

The running app does not write `data/scenarios/` or `data/results/`. `pnpm scenarios` and `pnpm import-data` are the commands that read those folders. A shell may still write a file. An action started from the page writes MongoDB.

### Export

`pnpm export-data` writes benchmark JSON to `data/export/`, or to the folder named by `--path`. Every export includes the schema metadata. The file holds scenarios, models, results, evaluations, scores, stats, and inference overrides. It does not hold the data key or encrypted secrets. `--dry-run` prints the plan and writes nothing.

A full database backup uses `mongodump`. That dump does not include the data key. Copy the data key separately.

## Summary

```
scenario (one document per id, context size only)
    │
    ├── inference override (optional, per model, overridden fields only)
    │
    ├── result (scenario + model)              ← replaced on Update or on a missing Run
    │
    ├── evaluation (scenario + evaluation model)  ← Run updates uncovered models
    │
    └── score table (same identity as the evaluation)
```

Changing questions, the system prompt, or the scenario context size clears every result, evaluation, score, scenario stats document, and pin for the scenario. Inference overrides stay. Changing an inference override clears the result and that model's evaluation coverage. A successful benchmark clears that model's evaluation coverage and leaves the other models in place. Evaluation Run updates the selected uncovered models. Evaluation Update starts a new evaluation for the selection.
