# LM Benchmark

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

LM Benchmark tests local models by asking them a series of questions across topics and categories. It saves each model's answers, then evaluates, ranks, and scores them. You get a set of small-model results you can read through. They show how different models respond, behave, and perform, and they help you understand their capability and decide which model to use for a task.

## Test Example

Here is an example of a test that tests the local models on a code completion task.

This test is interesting. It simulates the model's ability to fill in the middle (FIM) while writing code.
Only certain models have the capability for FIM, but the test is a question and the model should be able to respond reasonably well.

| Model | t/s | Time | Correctness | Quality |
| --- | ---: | ---: | ---: | ---: |
| Qwen2.5 Coder 32B Instruct | 6 | 51s | 85 | 75 |
| Qwen3.6 35B A3B | 43 | 16s | 85 | 70 |
| Qwen3 Coder 30B | 61 | 8s | 80 | 70 |
| Gemma 4 E2B | 193 | 5s | 70 | 65 |
| LFM2.5 2.6B | 253 | 13s | 60 | 65 |
| Nemotron 3 Nano 4B | 225 | 3s | 55 | 60 |
| Qwen2.5 Coder 1.5B Instruct | 297 | 2s | 45 | 50 |
| LFM2.5 230M | 962 | 1s | 10 | 15 |

#### Evaluation Example

The top model with the best score performed the slowest. Qwen2.5 Coder 32B took 51s at 6 t/s, and the evaluation called it the closest to something you could use without a major rewrite.

A few of the smaller models stood out.

Gemma 4 E2B scored 70 for correctness, in the same range as models several times its size, and it finished in 5s at 193 t/s. The evaluation called it fast and reasonably correct. It still added extra error handling the question did not ask for.

LFM2.5 2.6B scored 60 for correctness and 65 for quality. That sits near several 8B to 14B results. It still wrote a full docstring, which this question did not want.

Nemotron 3 Nano 4B scored 55. It was not the most correct model. The evaluation said it came the closest to returning only the function.

Qwen2.5 Coder 1.5B scored 45. The evaluation called it the least broken of the small models, and the best attempt at the user filter. Quite a few larger models skipped that filter.

LFM2.5 230M ran at 962 t/s and finished in 1s. Correctness was 10. The code was syntactically broken.

See the test [question](data/scenarios/code/fim%201/question1.md)
See the test [results](data/results/code/fim%201/results.md)

## Get Started

The app has two `package.json` files. The root package, `lm-benchmark`, covers the backend and the project. The package in `frontend/` covers the React app. The scenario document holds the questions. The shells in `backend/shell/` run the workflow, and the services store the answers in MongoDB. From the repository root:

```bash
pnpm models
pnpm scenarios
pnpm benchmark
pnpm evaluate
pnpm export-data
```

See the documentation to [get started](documentation/get-started.md)

The settings page is in the React app. Start `pnpm api` from the root package, and in another terminal run `pnpm dev` from the frontend package. Appearance, language, the console, LM Studio, the evaluation provider, and benchmark numbers are saved in MongoDB. API keys are entered there and are not shown again. The console sits along the bottom of the shell.

## Documentation

| Document | Description |
| --- | --- |
| [Get Started](documentation/get-started.md) | How to run the shells, their options, and where the data is stored |
| [Data and behavior](documentation/data-and-behavior.md) | Data shapes, keys, rules, and behavior |
| [User interface](documentation/user-interface.md) | Layout, navigation, and behavior of each main view |
| [Evaluation information](documentation/evaluation.md) | How to score stored transcripts with a cloud model |
| [Evaluation instructions](documentation/instructions.md) | Instructions for the cloud model evaluation |
| [Example scenario](documentation/example/examples.md) | An example of a question |
| [Project briefing](documentation/lm-benchmark.md) | The full description for a model that cannot open the repo |
| [Manual evaluation](documentation/manual%20workflow/workflow.md) | The same test done by hand in LM Studio |
| [Manual evaluation instructions](documentation/manual%20workflow/instructions-prompt.md) | The prompt to paste if you score a batch yourself |
| [MongoDB](documentation/mongodb.md) | Collections, indexes, and document shapes |
| [Console](documentation/console.md) | The pure console panel: messages, options, and folding |
| [Event system](documentation/event-system.md) | The reusable event feed: publish, keep versus live, and the stream |
| [Console and events](documentation/console-and-events.md) | How this app hosts the console and stores events |
| [MongoDB setup](documentation/mongodb-setup.md) | How to start the database |
| [Short summary](documentation/summary-app.md) | A one-page description of the app |
| [Changelog](CHANGELOG.md) | What changed |
| [AGENTS.md](AGENTS.md) | Notes for a coding agent working in this repo |

## License

Copyright (c) 2026 BillyJoe Garcia
[garciaba79](https://github.com/garciaba79)
[MIT](LICENSE)
