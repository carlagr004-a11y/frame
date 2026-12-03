# Model and tool check, 2026-11-26

Raw results of the checks behind `handbook/current-models.md`, kept as they were found. Do not edit; add a new
dated file for a new check.

## Package versions (npm and PyPI, 2026-11-26)

npm: @huggingface/transformers 4.3.2 (2026-11-25), onnxruntime-web 1.31.1 (2026-11-12),
@mlc-ai/web-llm 0.2.89 (2026-11-17), @wllama/wllama 4.0.0 (2026-11-22), @mediapipe/tasks-vision
1.2.3 (2026-11-22), kokoro-js 1.2.1 (2025-05-03), @techstark/opencv-js 5.0.0-release.1 (2026-06-24),
pyodide 314.0.8 (2026-11-13), vite 8.4.0.

PyPI: ultralytics 8.4.220 (2026-11-26), unsloth 2026.11.12 (2026-11-25), transformers 5.24.1,
peft 0.22.0, trl 1.19.0, torch 2.15.0 (2026-10-28), mlx-lm 0.32.2 (2026-10-16), label-studio 1.23.2
(2026-09-29), huggingface_hub 2.5.0, hf 2.5.0 (CLI), rfdetr 1.12.1 (2026-11-12), optimum 2.3.0,
onnx 1.23.2, gradio 6.32.0, uv 0.13.10.

Node.js: LTS v26.13.1 "Lithium" (2026-11-10), v24 "Krypton" in maintenance.

PyTorch 2.15.0 Windows wheels on download.pytorch.org: cpu, cu132, cu134.

GitHub: ostris/ai-toolkit main at 73c84b09 (2026-11-18); its README lists FLUX.2-klein-base-4B and
9B, flux-3-image-klein-base, Z-Image, Z-Image-Turbo, Z-Image-De-Turbo; Windows: `run_windows.bat`,
macOS experimental (`run_mac.zsh`), manual install with torch 2.13.0 and cu130; UI at
localhost:8675. Nerogar/OneTrainer master at f958e527 (2026-11-17). unslothai/unsloth release
v0.1.925-beta (2026-11-25); Unsloth Desktop for Windows, macOS and Linux; winget id UnslothAI.Unsloth.
ComfyUI v0.46.0 (2026-11-18). Ultralytics model assets: latest release v8.4.0 (2026-01-13, YOLO26).
anomalyco/opencode (formerly sst/opencode): AGENTS.md in the project root; CLAUDE.md as fallback;
skills in `.opencode/skills`, `.claude/skills` or `.agents/skills`.

GitHub Actions: actions/checkout v7.0.1, actions/setup-node v7.1.0, actions/configure-pages v6.0.0,
actions/upload-pages-artifact v5.0.0, actions/deploy-pages v5.0.1.

## Hugging Face API (2026-11-26)

`/api/models/<id>`: license, total weights, gated.

| Model | License | Weights | Gated | Created |
|---|---|---|---|---|
| black-forest-labs/flux-3-image-klein | flux-kommunity-license | 5.55 B | auto | 2026-10-13 |
| black-forest-labs/flux-3-image-klein-base | flux-kommunity-license | 5.54 B | auto | 2026-10-13 |
| black-forest-labs/FLUX.2-klein-base-4B | apache-2.0 | | no | 2026-01 |
| Tongyi-MAI/Z-Image | apache-2.0 | 6.15 B | no | 2026-01-23 |
| Tongyi-MAI/Z-Image-Turbo | apache-2.0 | | no | 2025-11-25 |
| Qwen/Qwen-Image-2.1 | qwen-research | 7.12 B | no | 2026-09-14 |
| Qwen/Qwen3.8-27B | apache-2.0 | 27.8 B | no | 2026-08-05 |
| Qwen/Qwen3.8-Flash-Next | qwen-community-1.0 | 180 B | auto | 2026-08-24 |
| Qwen/Qwen3.5-0.8B, 2B, 4B, 9B | apache-2.0 | 0.87, 2.27, 4.66, 9.65 B | no | 2026-03-02 |
| google/gemma-4-E2B-it, E4B-it, 12B-it | apache-2.0 | 5.12, 8.00, 11.96 B | no | 2026 |
| google/embeddinggemma-2 | apache-2.0 | 0.74 B | no | 2026-09-14 |
| LiquidAI/LFM3-1.7B | lfm1.0 | 1.73 B | no | 2026-10-27 |
| thinkingmachines/Inkling-2-Mini | apache-2.0 | 26.4 B | no | 2026-11-17 |
| apple/DepthPro2-S | apple-amlr | 24 M | no | 2026-11-05 |
| depth-anything/DA3-SMALL, BASE, LARGE-1.1 | apache-2.0 | 34 M, 135 M, 411 M | no | 2025-11 to 12 |
| facebook/sam3 | other | 0.86 B | manual | 2025-11-07 |
| briaai/RMBG-2.0 | bria-rmbg-2.0 | | auto | 2024-10-29 |
| briaai/RMBG-3.0 | bria-fibo | 8.1 B | auto | 2026-11-10 |
| Qwen/Qwen3-ASR-0.6B-hf | apache-2.0 | 0.78 B | no | 2026-06-26 |

Browser builds found: onnx-community/Qwen3.5-0.8B-ONNX, 2B, 4B (2026-03, with `vision_encoder`
files), onnx-community/gemma-4-E2B-it-ONNX and E4B (transformers.js), onnx-community/embeddinggemma-2-ONNX
(2026-10-04), onnx-community/LFM3-1.7B-ONNX and LFM3-VL-2B-ONNX (2026-10-27),
onnx-community/depth-anything-v2-small (apache-2.0), onnx-community/sam2.1-hiera-tiny-ONNX,
onnx-community/rfdetr_nano, small, medium -ONNX (2025-07, transformers.js), onnx-community/siglip2-*
(2025), onnx-community/BEN2-ONNX (mit), onnx-community/Qwen3-VL-2B-Instruct-ONNX,
onnx-community/whisper-large-v3-turbo, onnx-community/Kokoro-82M-v1.0-ONNX,
microsoft/Aion-1.0-Instruct-2.3B-ONNX-WebGPU (mit, onnxruntime-genai, 2026-11-18). No browser build
found for Depth Anything 3, Depth Pro 2, SAM 3, Qwen3-ASR.

Sorting `filter=transformers.js` by downloads returned mostly models from 2023 and 2024
(all-MiniLM-L6-v2, whisper-tiny, nomic-embed v1.5); sorting by `trendingScore` or `createdAt`
returned the 2026 releases. This is why `handbook/choosing-models.md` warns against sorting by downloads.

## Web search notes (2026-11-26)

- FLUX.3 Image Klein: open weights under the FLUX Kommunity License, free commercial use below USD 5
  million annual revenue; LoRA training supported in ai-toolkit from release; base checkpoint for
  fine-tuning; reported to run on 8 GB of graphics memory (the-decoder.com, huggingface.co/blog/flux-3).
- FLUX.2 klein: base variants for fine-tuning; 4B Apache-2.0, 9B FLUX Non-Commercial
  (docs.bfl.ai/flux_2/flux2_klein_training).
- Kaggle: about 30 GPU hours per week, sessions up to 12 hours; Colab free tier limits are not
  published and vary.
