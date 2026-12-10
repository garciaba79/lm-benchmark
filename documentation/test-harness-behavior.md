# Benchmark behavior

The test harness keeps a complete history of every test. The UI later decides what to show by default.

## Snapshot

A result snapshot is defined by three things at a specific moment:

- the model key
- the inference settings that were used
- the scenario version that was used

That combination is the identity of the run. Every benchmark execution creates one snapshot. If the model, the settings, or the scenario version changes, it is a different snapshot.

Each stored document keeps that UUID in `_id`. Use `_id` to load that exact document. It does not replace the snapshot identity above. A new dated copy receives a new `_id`.

## What is stored

- Models collection: current active list only (what LM Studio has right now). A model that disappears is marked inactive. History is not kept here. Models are not marked for deletion. Purge removes an inactive model only when no result, score, evaluation, scenario, or stats row still references its key. An active model stays.
- Scenario versions: every saved state of a scenario (questions, system prompt, inference defaults, etc.). Newest date is current.
- Result snapshots: one document per benchmark run. Must contain the model snapshot (key, display name, settings used), the inference settings used, and a reference to (or copy of) the scenario version used. Dated by run time.
- Evaluations: always belong to a result snapshot. A snapshot can have 0, 1, or many evaluations. An evaluation must never exist without a linked snapshot. Dated by evaluation time.
- Jobs: ephemeral status records for live runs.
- App info: small document for application-level facts such as last models refresh time and the global process lock.

## Delete and marked for deletion

Documents are either active or marked for deletion. The field is `deleted_at`, an ISO time. `mode` stays `none`, `update`, or `refresh`. It is not the deletion mark.

- A delete action marks the document for deletion and records the time.
- Documents marked for deletion are retained for one year (the default duration set in Settings) or until the user runs the purge action in Settings.
- Reads that serve the app skip documents with `deleted_at` set. The Scenarios page lists only scenarios that are not marked.
- The Scenarios page does not clear the mark.
- Models are not marked for deletion. They use the active/inactive flag.

Cascades:

- Deleting a result marks that result and any evaluations that point at it.
- Deleting a scenario version marks that version and any results or evaluations that belong only to it.
- Deleting an entire scenario marks every version of the scenario and its results, evaluations, scores, and scenario stats.
- Deleting an evaluation marks only that evaluation.

The purge action permanently removes documents that are marked for deletion and past the retention period (or all marked documents, depending on the button). It also drops that scenario from the shared root stats rows. Question files stay on disk.

## Execution flexibility

The user can run any mix:

- one model, several models, or all active models
- change settings and re-run the same model (new snapshot)
- run the same exact snapshot more than once (multiple dated results)
- run evaluations immediately or at any later time
- run evaluations against one, several, or all existing snapshots

All of these are valid. The harness simply records what was executed.

A long-running process (models refresh, benchmark, evaluate) acquires a global lock. While the lock is held, no other long-running process can start. The lock is released when the process finishes, fails, or is cancelled. The app also treats a live workflow as busy. Scenario saves, deletes, restores, purges, and the settings a run reads are refused until it finishes. Appearance, language, and the console stay available. The busy job is the one in the API process, or a stored running job whose process is still alive.

## What a service write stores

`pnpm benchmark` inserts a result. The document has the model key, `created`, `model` (display name, context length, and the inference settings that were used), top-level `inference`, `questions`, `scenario_settings`, and `scenario_version` when that scenario copy has a date. It does not replace an older result.

`pnpm evaluate` inserts an evaluation only when `results` lists each scored result as `{ scenario, key, created }`. A batch with no result link is not written. The score table is inserted as its own dated copy and carries the same links.

`pnpm scenarios` reads the question files. Category is the parent folder. A change to the questions, test, system prompt, or inference inserts a new scenario document. That copy keeps the helper summary and `deleted_at` and starts with no run of its own. Status counts only a result that belongs to the current copy. The newest date is the current copy. The models collection is not versioned.

The scenario page reads that current copy when it is not marked for deletion. Delete is on that page. The list does not delete. An edit updates the copy in place when no live result records its `scenario_version.created`. When a live result does, the edit inserts the next dated copy and leaves the used copy unchanged. The new copy starts with status `none`, no last run, and does not keep historic models, the evaluation section, or the results placeholder. A result with no scenario version does not freeze the copy. When the scenario folder already exists, the edit also writes that folder's `test.json`, question files, `system.md`, and `inference.json`. It does not create a folder, and it does not change a parent folder. Clearing the prompt sets `"system_prompt": false` in `test.json` and removes the scenario's own `system.md`. Clearing inference writes `{}` when an inference file would otherwise be inherited.

`update` skips a model when the newest result is the same snapshot. A stored scenario version and the inference settings must match. An imported result has no scenario version, so it stays in place unless its questions, system prompt, or stored inference settings differ. `refresh` inserts another dated result for the same model, settings, and scenario version. Current reads use the newest date. `listScenarioVersions`, `listResults`, and `listEvaluations` return the older copies.

Inference settings on a scenario are the stored overrides. The edit page asks LM Studio for the loaded model's config and shows those values, including a value that is still the default. It does not load or unload a model. A refresh control resets one value when it differs from the LM Studio default, and it stays disabled when the value already matches. Reset to defaults clears every stored override. A stored value that matches the live default is not an override. When LM Studio is not running, the same controls still edit the stored overrides and the per-value reset stays hidden.

## Versioning and display

- Newest date is the current version for scenarios, results, and evaluations.
- The UI will default to showing the latest scenario, the latest result per snapshot, and the matching latest evaluation.
- Filters and search will later allow viewing any historical version, any model (active or inactive), any settings, or any date.
- The UI never mismatches an evaluation with a result from a different snapshot.
- Pins store the document `_id`. When the list of pins is loaded, any pin whose document is missing or marked for deletion is removed.

## Historical import note

The one-time file import paired evaluations to results by calendar day when possible. When dates did not match, evaluations were still imported. Future imports (individual files or UI-driven) will create exact links. Incomplete or one-off historical records were stored as-is.
