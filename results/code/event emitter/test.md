# Test: Typed Event Emitter

**Description:** Pure TypeScript challenge. Implement a generic event emitter with on, off, once, and emit. Tests generics, listener management, and edge cases. No external libraries.

Scenario folder: code/event emitter  

Run time: 2026-11-30T14:05:25.603Z  

Models recorded: 40  

## Models

- LFM2.5 230M (230M / Q5_K_M / 0.16 GB) Context: 16K → `lfm2.5-230m.md`
- LFM2.5 350M (350M / Q5_K_M / 0.24 GB) Context: 16K → `lfm2.5-350m.md`
- LFM2.5 1.2B Instruct (1.2B / Q5_K_M / 0.79 GB) Context: 16K → `lfm2.5-1.2b-instruct.md`
- LFM2.5 1.2B Thinking (1.2B / Q5_K_M / 0.79 GB) Context: 16K → `lfm2.5-1.2b-thinking.md`
- Qwen2.5 Coder 1.5B Instruct (1.5B / Q4_K_M / 0.92 GB) Context: 8K → `qwen2.5-coder-1.5b-instruct.md`
- LFM2.5 2.6B (2.7B / Q5_K_M / 1.81 GB) Context: 16K → `lfm2.5-2.6b.md`
- LFM2.5 VL 3B (3B / Q5_K_M / 2.6 GB) Context: 16K → `lfm2.5-vl-3b.md`
- Ministral 3 3B Instruct 2512 (3B / Q4_K_M / 2.78 GB) Context: 16K → `ministral-3-3b-instruct-2512.md`
- Ministral 3 3B Reasoning 2512 (3B / Q5_K_M / 2.3 GB) Context: 16K → `ministral-3-3b-reasoning-2512.md`
- Nemotron 3 Nano 4B (4.0B / Q4_K_M / 2.64 GB) Context: 16K → `nvidia-nemotron-3-nano-4b.md`
- Qwen3.5 4B (4B / Q4_K_M / 3.15 GB) Context: 16K → `qwen3.5-4b.md`
- Gemma 4 E2B (4.6B / Q4_K_M / 4.11 GB) Context: 16K → `google-gemma-4-e2b.md`
- Falcon H1 7B Instruct (7B / Q5_K_M / 5.02 GB) Context: 16K → `falcon-h1-7b-instruct.md`
- Falcon H1R 7B (7B / Q5_K_M / 5.02 GB) Context: 16K → `falcon-h1r-7b.md`
- Qwen2.5 Coder 7B Instruct (7B / Q4_K_M / 4.36 GB) Context: 16K → `qwen2.5-coder-7b-instruct.md`
- Mamba Codestral 7B v0.1 (7.3B / IQ4_XS / 3.65 GB) Context: 32K → `mamba-codestral-7b-v0.1.md`
- Gemma 4 E4B (7.5B / Q4_K_M / 5.89 GB) Context: 16K → `google-gemma-4-e4b.md`
- Deepseek Coder 6.7B Instruct (8B / Q4_K_M / 3.8 GB) Context: 16K → `deepseek-coder-6.7b-instruct.md`
- Granite 4.1 8B (8B / Q4_K_M / 4.98 GB) Context: 16K → `granite-4.1-8b.md`
- LFM2.5 8B A1B (32x959M / Q5_K_M / 5.62 GB) Context: 16K → `lfm2.5-8b-a1b.md`
- Ministral 3 8B Instruct 2512 (8B / Q4_K_M / 5.64 GB) Context: 16K → `ministral-3-8b-instruct-2512.md`
- Rnj 1 (8.3B / Q4_K_M / 4.76 GB) Context: 16K → `essentialai-rnj-1.md`
- DeepSeek v4 Pro Qwen3.5 9B UNCENSORED Heretic (9B / Q4_K_M / 6.24 GB) Context: 16K → `deepseek-v4-pro-qwen3.5-9b-uncensored-heretic.md`
- Nvidia NVIDIA Nemotron Nano 9B v2 (9B / Q5_K_M / 6.58 GB) Context: 16K → `nvidia_nvidia-nemotron-nano-9b-v2.md`
- Ornith 1.5 9B (9B / Q4_K_M / 6.24 GB) Context: 16K → `ornith-1.5-9b.md`
- Qwen3.5 9B (9B / Q4_K_M / 6.1 GB) Context: 16K → `qwen-qwen3.5-9b.md`
- Qwen3.5 9B The Defiant Fable Uncnr Heretic NEO MAX (9B / Q4_K_S / 7.8 GB) Context: 16K → `qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp.md`
- Gemma 4 12B (12B / Q4_K_M / 7.04 GB) Context: 16K → `google-gemma-4-12b.md`
- Qwen2.5 Coder 14B (14B / Q4_K_M / 8.37 GB) Context: 16K → `qwen-qwen2.5-coder-14b.md`
- Qwen3 14B (14B / Q4_K_M / 8.38 GB) Context: 16K → `qwen-qwen3-14b.md`
- Phi 4 (15B / Q4_K_M / 8.43 GB) Context: 16K → `microsoft-phi-4.md`
- GPT-OSS 20B (20B / MXFP4 / 11.28 GB) Context: 16K → `openai-gpt-oss-20b.md`
- Lfm2 24B A2B (64x1.3B / Q4_K_M / 13.43 GB) Context: 16K → `liquid-lfm2-24b-a2b.md`
- LFM2.5 24B A2B (64x1.4B / Q4_K_M / 13.53 GB) Context: 16K → `lfm2.5-24b-a2b.md`
- Gemma 4 26B A4B QAT (26B-A4B / Q4_0 / 14.56 GB) Context: 16K → `google-gemma-4-26b-a4b-qat.md`
- Qwen3.8 27B (27B / Q4_K_M / 16.52 GB) Context: 16K → `qwen-qwen3.8-27b.md`
- Qwen3.8 27B UD (27B / Q3_K_XL / 13.11 GB) Context: 16K → `unsloth-qwen3.8-27b.md`
- Qwen3 Coder 30B (30B-A3B / Q4_K_M / 17.35 GB) Context: 16K → `qwen-qwen3-coder-30b.md`
- Qwen2.5 Coder 32B Instruct (32B / Q4_K_M / 18.49 GB) Context: 16K → `qwen2.5-coder-32b-instruct.md`
- Qwen3.6 35B A3B (35B-A3B / Q4_K_M / 20.55 GB) Context: 16K → `qwen-qwen3.6-35b-a3b.md`

## Evaluation status

#### Model results evaluated

40 / 40 models

#### Models missing

None
