# LM Benchmark

Short description of the project. The full briefing is [lm-benchmark.md](lm-benchmark.md). Data rules are in [data-and-behavior.md](data-and-behavior.md).

LM Benchmark tests local models by asking them a series of questions across topics and categories. It saves each model's answers and speed numbers, then can ask an evaluation model to score them. That model can be a cloud model or a model in LM Studio.

Each scenario is one document identified by its category path. The document holds the questions, name, description, system prompt, and an optional context size. The running app reads and writes that document. `pnpm scenarios` and import read the question folders. Import does not replace an id that is already stored.

## Shells

The shells live in `backend/shell/`. Run them from the repository root with pnpm. Each shell calls a service, and the service writes the database.

- `pnpm models` reads the LLMs currently in LM Studio and stores them. Listed models are active. A model that is no longer listed stays stored and is marked inactive.
- `pnpm scenarios` reads the question folders and updates the single live scenario document for each id.
- `pnpm benchmark` loads one model at a time and asks the questions in order. Run fills missing results. Update replaces the selected pairs.
- `pnpm evaluate` scores a scenario with the evaluation model saved in Settings. Run is incremental. `--force` starts a fresh evaluation.
- `pnpm import-data` inserts copies from `scenarios/` and `results/`. It does not read `archive/`. It leaves documents that are already stored.

An empty selection means all eligible rows. Inference overrides are per scenario + model and store only values that differ from LM Studio. The result records the settings that were sent.
