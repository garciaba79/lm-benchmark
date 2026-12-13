# LM Benchmark

Short description of the project. The full briefing is [lm-benchmark.md](lm-benchmark.md). Data rules are in [data-and-behavior.md](data-and-behavior.md).

LM Benchmark tests local models by asking them a series of questions across topics and categories. It saves each model's answers and speed numbers, then can ask a cloud model to evaluate, rank, and score them.

Each scenario is one document identified by its category path. The document holds the questions, name, description, system prompt, and an optional context size. The running app reads and writes that document. Question files on disk are only used by the one-time import.

## Shells

The shells live in `backend/shell/`. Run them from the repository root with pnpm. Each shell calls a service, and the service writes the database.

- `pnpm models` reads the LLMs currently in LM Studio and stores them. Listed models are active. A model that is no longer listed stays stored and is marked inactive.
- `pnpm scenarios` reads the question folders and updates the single live scenario document for each id.
- `pnpm benchmark` loads one model at a time, asks the questions in order, and replaces the result for each selected scenario + model pair.
- `pnpm evaluate` ranks a scenario with the provider saved in Settings. It is incremental by default. A re-evaluate-all action starts a fresh evaluation.
- `pnpm import-data` inserts copies from the folders `scenarios/`, `results/`, and `archive/`. It leaves documents that are already stored.

Modes (All, Selection, Modified, Missing) exist only in the UI as filters. The service receives the resolved lists and replaces the matching results. Inference overrides are per scenario + model. The result always records the exact settings that were used.
