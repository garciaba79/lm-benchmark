This prompt is for the earlier file-based scenarios. The app contract is `documentation/data-and-behavior.md`.

You are helping me create a new test scenario for the LM Benchmark project.

First, read these two documents so you understand the project and the expected file format:

- Project briefing: https://github.com/garciaba79/lm-benchmark/blob/next/documentation/lm-benchmark.md
- Example scenario (structure and style): https://github.com/garciaba79/lm-benchmark/tree/next/data/scenarios/code/event%20emitter

A scenario is a folder that contains:
- `test.json` (name, description, and `"system_prompt": true`)
- `system.md` (a short system prompt)
- `question1.md`, `question2.md`, … (one file per turn, no gaps)

The models that will run these scenarios range from 1.2B to 27B. Keep every turn clear and direct. Prefer short instructions over open questions. Do not ask the model to invent a plan or design unless that is the explicit goal of the turn. When the human is driving the design, put the design details, data shapes, and any needed facts into the turns. Work in small, incremental steps. Early turns can set context and rules. Later turns ask for one concrete piece of work. A final turn can ask for a short summary of what was completed.

After you have read the documents above, wait for me to tell you what scenario I want. Then create the full set of files (`test.json`, `system.md`, and the numbered question files) that implement that scenario. Output each file with a clear filename so I can copy them into the repository.