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

- Models collection: current active list only (what LM Studio has right now). A model that disappears is marked inactive. History is not kept here.
- Scenario versions: every saved state of a scenario (questions, system prompt, inference defaults, etc.). Newest date is current.
- Result snapshots: one document per benchmark run. Must contain the model snapshot (key, display name, settings used), the inference settings used, and a reference to (or copy of) the scenario version used. Dated by run time.
- Evaluations: always belong to a result snapshot. A snapshot can have 0, 1, or many evaluations. An evaluation must never exist without a linked snapshot. Dated by evaluation time.
- Jobs: ephemeral status records for live runs.

## Execution flexibility

The user can run any mix:

- one model, several models, or all active models
- change settings and re-run the same model (new snapshot)
- run the same exact snapshot more than once (multiple dated results)
- run evaluations immediately or at any later time
- run evaluations against one, several, or all existing snapshots

All of these are valid. The harness simply records what was executed.

## What a service write stores

`pnpm benchmark` inserts a result. The document has the model key, `created`, `model` (display name, context length, and the inference settings that were used), top-level `inference`, `questions`, `scenario_settings`, and `scenario_version` when that scenario copy has a date. It does not replace an older result.

`pnpm evaluate` inserts an evaluation only when `results` lists each scored result as `{ scenario, key, created }`. A batch with no result link is not written. The score table is inserted as its own dated copy and carries the same links.

`pnpm scenarios` reads the question files. Category is the parent folder. A change to the questions, test, system prompt, or inference inserts a new scenario document. The newest date is the current copy. The models collection is not versioned.

`update` skips a model when the newest result is the same snapshot. A stored scenario version and the inference settings must match. An imported result has no scenario version, so it stays in place unless its questions, system prompt, or stored inference settings differ. `refresh` inserts another dated result for the same model, settings, and scenario version. Current reads use the newest date. `listScenarioVersions`, `listResults`, and `listEvaluations` in `backend/db/history.ts` return the older copies.

## Versioning and display

- Newest date is the current version for scenarios, results, and evaluations.
- The UI will default to showing the latest scenario, the latest result per snapshot, and the matching latest evaluation.
- Filters and search will later allow viewing any historical version, any model (active or inactive), any settings, or any date.
- The UI never mismatches an evaluation with a result from a different snapshot.

## Historical import note

The one-time file import paired evaluations to results by calendar day when possible. When dates did not match, evaluations were still imported. Future imports (individual files or UI-driven) will create exact links. Incomplete or one-off historical records were stored as-is.