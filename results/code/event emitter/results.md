# Evaluation Results

## Summary

Tested five small local models on implementing a generic TypedEventEmitter in TypeScript with strict requirements for on/off/once/emit and example usage. All outputs contained functional issues or syntax errors; the 1.2B instruct and Qwen coder variants produced the most usable scaffolding while smaller models failed to implement core logic. Newer 2.6B-4B models showed incremental improvements in once handling but still had type and removal bugs. Among the new batch, mamba-codestral-7b-v0.1 and deepseek-coder-6.7b-instruct performed best while lfm2.5-8b-a1b had broken once and syntax issues. The five newest models show mixed results with qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b offering the strongest new scaffolding. The five additional large models (phi-4, gpt-oss-20b, lfm2 variants, gemma-26b) produced stronger scaffolding overall with fewer syntax issues but still exhibited once reference and void-payload handling problems. The newest 27B-35B Qwen variants deliver high-quality scaffolding with minor once reference and void handling issues.

## Key takeaways

- Larger models in the set produced better-structured code with fewer syntax errors.
- No model delivered a fully correct implementation of once and multiple-listener handling.
- Speed was high across all runs but did not correlate with code quality.
- VL and instruct variants handled wrapper patterns for once better than reasoning or nano models.
- qwen2.5-coder-7b-instruct gave the cleanest once implementation among new models.
- mamba-codestral-7b-v0.1 produced solid once wrapper and clean structure.
- ministral-3-8b-instruct-2512 produced the best new implementation with proper Map/Set usage.
- qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp produced the strongest overall new implementation with correct once and off handling.
- gpt-oss-20b and phi-4 gave the strongest implementations among the newest large models.
- qwen3-coder-30b and qwen3.6-35b-a3b produced the strongest implementations among the newest 27B-35B models.

## Practical notes

- All outputs require moderate to heavy edits before use; none are production-ready.
- Faster models (230m/350m) give quick but unusable drafts that still need full rewrites.
- 1.2B instruct and Qwen outputs can serve as reasonable starting points with targeted fixes.
- 2.6B and 3B models reduce edit time slightly due to better structure but still need once fixes.
- 7B coder model reduces edit time further but still needs payload and once reference fixes.
- mamba and deepseek 6.7B-7B models offer good scaffolding with moderate once/off fixes needed.
- ministral-3-8b-instruct-2512 offers usable scaffolding with light once and example fixes.
- qwen3.5-9b-the-defiant-fable and qwen2.5-coder-14b reduce edit time the most among newest models.
- phi-4 and gpt-oss-20b reduce edit time the most among the five newest large models.
- qwen3-coder-30b and qwen3.8-27b reduce edit time the most among the newest 27B-35B models.

## Additional notes

- All models ignored the exact event map example in the prompt.
- None handled the 'done: void' case correctly.
- Newer models still struggle with exact listener identity in off/once.
- falcon-h1r-7b produced no usable code despite long generation time.
- mamba-codestral used correct once wrapper but example off call was invalid.
- New 9B models vary widely in once correctness and type safety.
- qwen3.5-9b-the-defiant-fable used array storage and proper once wrapper removal.
- gpt-oss-20b used descriptor objects to preserve original listener references.
- qwen3-coder-30b once wrapper removal uses incorrect cast preventing exact off.

## Results

| Model | t/s | Correctness | Quality | Task understanding | Instruction following | Usefulness | Faithfulness | Pros | Cons | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openai/gpt-oss-20b | 107 | 85 | 88 | 90 | 88 | 85 | 85 | Uses descriptor objects to preserve original listener references for reliable off and once. | Example once registration for error uses inline arrow that cannot be removed later. | Highest quality new output with minimal edits required. |
| qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp | 104 | 82 | 85 | 90 | 85 | 80 | 85 | Clean array storage, correct once wrapper, and proper off filtering with good example coverage. | once wrapper is stored under a different reference so user cannot off the original listener. | Strongest new model with minimal edits needed for production use. |
| microsoft/phi-4 | 76 | 78 | 82 | 88 | 85 | 80 | 82 | Clean once wrapper and readable structure with correct off by reference. | Example emit for done event omits the required payload argument. | Strong implementation among new large models with only minor example fixes needed. |
| qwen/qwen2.5-coder-14b | 74 | 78 | 82 | 85 | 80 | 78 | 80 | Concise correct once wrapper and clean off filtering with minimal code. | Example off call uses anonymous function that will never match registered listener. | High quality scaffolding with very light edits required. |
| qwen/qwen3-coder-30b | 50 | 78 | 82 | 88 | 80 | 78 | 80 | Concise once wrapper and clean off filtering with minimal code. | once wrapper removal uses incorrect cast preventing exact off match. | High quality scaffolding with very light edits required. |
| qwen/qwen3-14b | 74 | 75 | 80 | 85 | 80 | 75 | 80 | Simple and correct once wrapper plus readable example usage. | Example off call uses anonymous function that will never match registered listener. | Solid implementation nearly identical in quality to the 14B coder variant. |
| qwen/qwen3.6-35b-a3b | 42 | 75 | 80 | 85 | 78 | 75 | 78 | Uses listener entry objects with once flag and safe removal logic. | once stores flag but removal still relies on exact listener reference match. | Strong implementation among newest large models with minor example fixes needed. |
| qwen2.5-coder-7b-instruct | 141 | 75 | 80 | 85 | 80 | 75 | 80 | once correctly uses a wrapped listener that removes itself. | done emit in example is missing the required void payload argument. | Cleanest and most correct implementation among the new batch. |
| ministral-3-8b-instruct-2512 | 123 | 72 | 78 | 85 | 75 | 72 | 78 | Uses Map/Set with clean once wrapper and proper void handling in example. | once wrapper cast and example off calls use anonymous functions. | Strongest new model with good structure and moderate edit needs. |
| qwen/qwen3.8-27b | 19 | 72 | 78 | 85 | 78 | 72 | 78 | Clean Map storage and correct once wrapper pattern with readable example. | once wrapper off cast prevents exact listener removal and done emit uses undefined. | Solid large model scaffolding with moderate once reference fixes needed. |
| mamba-codestral-7b-v0.1 | 147 | 70 | 78 | 85 | 75 | 70 | 75 | once correctly wraps listener and removes via off reference. | example off call passes an anonymous function instead of registered listener. | Clean implementation with proper once handling among new 7B models. |
| lfm2.5-vl-3b | 280 | 70 | 75 | 80 | 75 | 75 | 80 | Correct wrapper pattern for once listener removal. | Example has payload type mismatch on error and done events. | Shortest output among new models yet most functional once logic. |
| unsloth/qwen3.8-27b | 15 | 70 | 75 | 82 | 75 | 70 | 75 | Good JSDoc and correct once wrapper self-removal logic. | once wrapper uses unknown cast and example off uses anonymous function. | Readable structure but requires once reference and void payload fixes. |
| essentialai/rnj-1 | 124 | 68 | 75 | 80 | 70 | 68 | 72 | Simple array storage with correct indexOf off and clean once wrapper. | Example omits payload on done emit and uses anonymous off calls. | Compact and readable but needs once reference fixes. |
| qwen2.5-coder-1.5b-instruct | 285 | 65 | 75 | 80 | 70 | 70 | 75 | Clean code style and good JSDoc comments. | once still calls off with wrong reference. | Slowest but highest readability. |
| deepseek-coder-6.7b-instruct | 135 | 65 | 70 | 80 | 65 | 65 | 70 | once wrapper attempts self-removal and example is concise. | once signature and cast mismatch prevent correct typing and removal. | Good base structure but requires once and type fixes. |
| liquid/lfm2-24b-a2b | 110 | 65 | 70 | 75 | 70 | 68 | 72 | Simple array storage and correct once wrapper pattern. | Example uses {} as any for done void payload and anonymous off call. | Readable but requires payload and reference fixes. |
| qwen2.5-coder-32b-instruct | 6 | 65 | 70 | 80 | 70 | 65 | 70 | Simple object storage and correct once wrapper pattern. | Example off call uses anonymous function and done emit lacks payload. | Readable but slower generation and needs once reference fixes. |
| lfm2.5-1.2b-instruct | 556 | 60 | 70 | 75 | 65 | 65 | 70 | Proper Map of arrays and correct on/off/emit logic. | once implementation is incorrect and example has type mismatches. | Best structural quality among the batch. |
| lfm2.5-24b-a2b | 93 | 60 | 65 | 70 | 65 | 62 | 68 | Separates regular and once listeners with safe emit copy. | once does not create entry if event unregistered and off may miss once listeners. | Long output with extra comments but once registration logic is incomplete. |
| falcon-h1-7b-instruct | 102 | 55 | 65 | 75 | 60 | 55 | 60 | once correctly wraps and removes itself after first call. | off uses indexOf on potentially undefined array and done emit lacks payload. | Includes a separate explanation section after the code. |
| google/gemma-4-12b | 79 | 55 | 65 | 75 | 60 | 55 | 60 | Clear structure and correct once wrapper pattern in the final implementation. | Constructor and once method contain unused and conflicting wrapper code. | Readable but requires cleanup of dead code before use. |
| granite-4.1-8b | 121 | 55 | 65 | 75 | 60 | 55 | 60 | once calls listener then offs the wrapper after emit. | off uses indexOf on wrapped listener instead of original causing removal failure. | Includes helpful comments and final console log in example. |
| ornith-1.5-9b | 174 | 50 | 65 | 75 | 60 | 52 | 55 | Good array storage, strict === off, and safe emit copy. | once wrapper creates new function so removal never matches. | Readable code but once is non-functional. |
| google/gemma-4-26b-a4b-qat | 53 | 50 | 60 | 70 | 55 | 55 | 60 | Uses Set for O(1) removal and attaches original to wrapper. | once wrapper calls off before listener and example uses undefined as any hacks for void. | Longer generation time with readable comments but order and type issues remain. |
| qwen3.5-4b | 173 | 45 | 60 | 70 | 55 | 50 | 50 | Uses Set storage and includes extra helper methods. | once wrapper offs the wrong listener reference and example has invalid event map syntax. | Extra methods like getListenerCount are present but not requested. |
| ministral-3-3b-instruct-2512 | 229 | 45 | 55 | 65 | 50 | 50 | 55 | Uses Set for listener storage which is efficient. | once and off implementations contain type and binding errors. | Example usage section demonstrates incorrect off calls. |
| google/gemma-4-e4b | 142 | 40 | 55 | 70 | 45 | 45 | 50 | Detailed comments and extensive example usage section. | once stores flag but removal logic uses index from copied array causing incorrect removal. | Overly complex internal tuple storage increases edit effort. |
| nvidia_nvidia-nemotron-nano-9b-v2 | 102 | 40 | 50 | 65 | 50 | 42 | 45 | Separates once and regular listeners with clear emit logic. | once does not wrap for exact removal and off uses anonymous functions. | Long generation time with incomplete once handling. |
| lfm2.5-2.6b | 279 | 35 | 60 | 70 | 50 | 40 | 55 | Good comments and readable structure. | once immediately removes listener so never fires. | Example contains invalid generic syntax on method calls. |
| qwen/qwen3.5-9b | 118 | 35 | 45 | 60 | 40 | 35 | 40 | Extensive internal comments and attempts to address multiple registration requirements. | Incomplete and contradictory code with broken storage logic and many unresolved TODOs. | Long rambling output with repeated analysis that never reaches a working implementation. |
| deepseek-v4-pro-qwen3.5-9b-uncensored-heretic | 190 | 35 | 40 | 60 | 45 | 35 | 40 | Includes comments and attempts once self-removal. | Broken class generic, listener keying via toString, and unsafe casts. | Long output with many type and removal bugs. |
| google/gemma-4-e2b | 207 | 30 | 45 | 60 | 40 | 35 | 35 | Clear comments and structured listener storage. | once implementation clears all listeners and replaces with broken single-use handler. | Listener typing uses internal type alias that is never properly defined. |
| ministral-3-3b-reasoning-2512 | 210 | 30 | 40 | 60 | 40 | 35 | 45 | Includes detailed explanation after the code. | Listener array typing is invalid and once casts are unsafe. | Event map defined as value instead of type in example. |
| lfm2.5-8b-a1b | 375 | 25 | 35 | 55 | 30 | 25 | 35 | Uses Map and Set for storage with readable JSDoc. | once never removes listener and example contains multiple syntax errors. | Fastest new model but implementation is non-functional. |
| lfm2.5-1.2b-thinking | 497 | 20 | 25 | 40 | 30 | 20 | 25 | Longer output with more comments. | Incorrect types and broken listener management. | Long generation time relative to other models. |
| nvidia/nemotron-3-nano-4b | 222 | 15 | 30 | 50 | 25 | 20 | 30 | Attempts uid tracking for duplicate listeners. | uid logic is broken in both off and once making removal impossible. | Longest generation time and most convoluted implementation. |
| lfm2.5-350m | 841 | 15 | 20 | 35 | 25 | 15 | 20 | Includes example usage section. | Severe type and syntax errors throughout. | Output is shorter but still broken. |
| lfm2.5-230m | 1046 | 10 | 15 | 30 | 20 | 10 | 15 | Extremely fast generation. | Implementation is non-functional with broken Map usage and missing logic. | Code would require complete rewrite. |
| falcon-h1r-7b | 98 | 0 | 0 | 0 | 0 | 0 | 0 | Extremely long generation time. | Produced no code output at all. | Model timed out or failed to respond with any implementation. |
