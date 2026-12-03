# Fine-tuning a small language model

Checked on 2026-11-26.

## Before fine-tuning

Try a system prompt and a few examples in the prompt first, with the same model you would fine-tune.
Often that is enough. Fine-tuning helps when you want a consistent voice or format that a prompt does
not hold, knowledge of a small special field, or a smaller model that behaves like a larger one on your
task. For facts from documents (a catalogue, an archive), retrieval (giving the model the relevant
passages with each question) is more reliable than fine-tuning.

## Base models

| Model | Sizes | License | Notes |
|---|---|---|---|
| Qwen3.5 (March 2026) | 0.8B, 2B, 4B, 9B; base and instruct versions | Apache-2.0 | reads pictures too; many languages; 0.8B and 2B run on phones and in WebLLM |
| Gemma 4 (April 2026) | E2B, E4B, 12B, 26B-A4B, 31B | Apache-2.0 | E2B and E4B read pictures and audio; strong in many languages |
| LFM3 (October 2026) | 1.7B | LFM license (free below USD 10 million revenue) | fast on processors |

For a browser site, 0.8B to 2B is the practical range: a 4-bit file of 0.5 to 1.5 GB. 4B works on
laptops with good graphics. Start from the instruct version when you want a chat model that already
follows instructions, and from the base version when you teach a completely new format.

## Data

A JSONL file of conversations (`datasets.md`). 100 to 1,000 examples; quality beats quantity. Keep 10
percent back for validation. Write examples in the language and voice the visitors will see.

## Tools

| Tool | Where | Notes |
|---|---|---|
| Unsloth notebooks | Colab or Kaggle (free GPUs) | official notebooks for Qwen3.5 and Gemma 4, text and vision, ending with GGUF export; start from these instead of an agent's script |
| Unsloth Desktop / Unsloth Studio | Windows, macOS, Linux; a desktop app and a web interface | training without code: load data, train, export GGUF |
| MLX-LM | Macs with Apple silicon | `uv run mlx_lm.lora --config lora_config.yaml`; fast on a Mac; its own adapter format |
| TRL with PEFT | any Python setup | the libraries under most other tools; more code |
| AI Showcase's browser trainer | the browser | trains LoRAs on Qwen3 0.6B on WebGPU, for small experiments |

Install Unsloth: from https://unsloth.ai/download, or with `winget install --id UnslothAI.Unsloth -e`
on Windows, or `brew install --cask unsloth` on a Mac. The notebooks are listed at
https://github.com/unslothai/notebooks.

Typical LoRA settings, as a starting point: rank 8 to 16, learning rate 2e-4 (Unsloth) or 1e-4 to
3e-4, 1 to 3 passes over the data, loss on the answers only. Watch the validation loss: when it rises
while training loss keeps falling, stop earlier.

## Into the browser

| Route | Steps | Runs in |
|---|---|---|
| GGUF | Unsloth's `save_pretrained_gguf` (or the GGUF export in Unsloth Desktop), quantised to `Q4_K_M` or `Q8_0` | wllama 4: load the GGUF file from Hugging Face; a LoRA can also stay a separate small GGUF adapter |
| ONNX | export with Optimum or use an existing `onnx-community` export of the base model; merged weights | Transformers.js |
| WebLLM | compile with MLC LLM | WebLLM; more work, best speed on WebGPU |

GGUF is the shortest path for students. Upload the file to your Hugging Face account (`../github-pages.md`)
and load it with wllama:

```js
import { Wllama } from 'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/index.js';
```

Check the wllama README for the current loading code and the paths of its WebAssembly files; they
change between versions. Small models answer in under a second per sentence on a laptop.

Test the exported file before building the page: run it in LM Studio or llama.cpp with the validation
questions and compare with the answers during training.
