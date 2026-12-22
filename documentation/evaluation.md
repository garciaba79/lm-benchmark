# Evaluation

How the app scores stored transcripts. The model that scores them is the evaluation model. It can be a cloud model or a model in LM Studio. Data rules are in [data-and-behavior.md](data-and-behavior.md).

## Setup

Open Settings and choose the provider and model. A new settings document selects Grok. The model list is fetched when the model field is used. LM Studio is one of the providers.

No provider API returns a default model. The app suggests `grok-4.3` for Grok, and uses that suggestion only when the live model list contains it. OpenAI, Gemini, Anthropic, and LM Studio have no suggested evaluation model. Evaluate and Evaluations list a provider only after Settings has saved both a key and a model for it. The shell still uses the active provider and its saved model. The Evaluate page sends the pair selected on that page.

## Running an evaluation

The Evaluate page uses the same two actions as Benchmark.

**Run** is incremental. For the selection, it scores models that have a result and are not already covered. A model is covered when the score table's result link matches that result's scenario id, model key, and `created` time. Covered models stay as they are.

**Update** discards the evaluation and the score table for the selected scenarios and the chosen evaluation model, then scores the selection from scratch.

Nothing selected means every scenario that is not marked for deletion, and every active model that has a result for those scenarios. A model with no result is skipped.

Each evaluation model has its own evaluation document and its own score table per scenario.

## What is stored

The evaluation document holds the scenario id, the provider, the evaluation model id, the conversation, token usage, and the result links that are covered.

The score table holds the summary, takeaways, practical, notes, and one row per model. The row fields are the model key, `avg_tps`, the six scores, pros, cons, and notes. The shape sent to the evaluation model is in [instructions.md](instructions.md).

A batch is written only after it succeeds. The score table stores the same result links as the evaluation.

## Shell

```bash
pnpm evaluate --scenario "function/fetch weather"
pnpm evaluate --force --scenario "function/fetch weather"
```

The default is Run. `--force` is Update. The Evaluate page uses those same two actions.

See [user-interface.md](user-interface.md) for the page layout.
