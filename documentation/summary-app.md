# LM Benchmark

Short description of the project. The full briefing, meant to be pasted to a cloud model, is [lm-benchmark.md](lm-benchmark.md).

LM Benchmark tests local models by asking them a series of questions across topics and categories. It saves each model's answers and speed numbers, then can ask a cloud model to evaluate, rank, and score them.

Each set of questions is a folder under `scenarios/` with `test.json` and `question1.md`, `question2.md`, and so on. Optional `system.md` and `inference.json` can sit in that folder, in a parent group, or in `scenarios/`. The shells read those files. The services store the answers, speed numbers, and scores in MongoDB.

## Shells

The shells live in `backend/shell/`. Run them from the repository root with pnpm. Each shell calls a service, and the service writes the database.

- `pnpm models` reads the LLMs currently in LM Studio and stores them. Listed models are active. A model that is no longer listed stays stored and is marked inactive.
- `pnpm scenarios` reads the question folders, rebuilds the scenario catalog, and keeps each scenario's mode. New scenarios start as `update`.
- `pnpm benchmark` loads one model at a time, asks the questions in order, and stores that model's transcript and stats.
- `pnpm evaluate` ranks a scenario with the provider saved in Settings. A new settings document starts on Grok. LM Studio can be selected as the evaluation provider.
- `pnpm import-data` inserts dated copies from the folders `scenarios/`, `results/`, and `archive/`. It leaves documents that are already stored.

A scenario's mode is `update` (store a result when the current snapshot is missing), `refresh` (run the active models again), or `none` (skip). A scenario is complete when every active model has a stored result for the current scenario version. A result counts when `scenario_version.created` matches that version. An imported result with no scenario version counts when its questions, system prompt, and inference match that version.
