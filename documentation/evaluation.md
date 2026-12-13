# Evaluation

How the app scores stored transcripts with a cloud model. Data rules are in [data-and-behavior.md](data-and-behavior.md).

## Setup

Open Settings and choose the provider and model. A new settings document selects Grok. The model list is fetched when the model field is used.

## Running an evaluation

The Evaluate page lets the user select scenarios and models and choose a judge. “Run evaluation” is incremental: it keeps previously scored models and only sends missing or changed results to the judge. “Re-evaluate all” discards the previous evaluation for the selected scenarios and judge and starts a fresh one.

The service skips any selected model that has no live result. The evaluation document stores the exact list of result keys it scored.

Different judges are allowed. Each judge has its own evaluation document per scenario.

## What is stored

An evaluation document holds:

- scenario id
- judge model id and provider
- the list of result identities that were scored
- the scores, ranks, and the judge conversation
- the number of models scored

A batch is written only after it succeeds.

## Shell

```bash
pnpm evaluate --scenario "function/fetch weather"
pnpm evaluate --force --scenario "function/fetch weather"
```

`--force` starts a fresh evaluation. The UI “Re-evaluate all” button does the same.

See [user-interface.md](user-interface.md) for the page layout.
