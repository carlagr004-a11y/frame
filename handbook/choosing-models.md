# Choosing a current model

Checked on 2026-11-26.

AI agents learned from text that is months or years old, and tutorials online are older still. Asked
for "a model for X", they often suggest what was popular two or three years ago. Students then build
on Stable Diffusion 1.5, YOLOv8 or Llama 2 when far better models with friendlier licenses exist.
This page is the routine for avoiding that. Agents follow it every time they pick a model.

## The routine

1. Name the task precisely: input, output, and where it runs (in the browser, on the student's
   computer, in Colab). "Find people in photos and outline them, in the browser" is a task; "vision
   AI" is not.
2. Read `current-models.md` for the task. Note its check date.
3. Look on Hugging Face for anything newer. Sort by trending or by creation date, never only by
   downloads: download counts favour models that have been around for years. The website works
   (https://huggingface.co/models, filter by task), and so does the API, which an agent can call:

   ```bash
   curl "https://huggingface.co/api/models?pipeline_tag=depth-estimation&sort=trendingScore&limit=20&expand[]=createdAt&expand[]=downloads"
   curl "https://huggingface.co/api/models?author=Qwen&sort=createdAt&limit=20&expand[]=createdAt"
   curl "https://huggingface.co/api/models/apple/DepthPro2-S"
   ```

   The last form returns one model's card data, with the license (`cardData.license`), the number of
   weights (`safetensors.total`) and whether it is gated (`gated`).
4. For the browser, check that a browser-ready version exists: an ONNX export (often from the
   `onnx-community` organisation, tagged `transformers.js`), a WebLLM build, or a GGUF file for
   wllama. A newer model without a browser version may cost weeks of conversion work; an older one
   that runs is often the better choice. Say so to the student.
5. Read the license on the model card (`ethics-and-licenses.md`). Research-only and non-commercial
   licenses are fine for a class project but may block later use.
6. Check whether the model is gated. A gated model asks every downloader to log in and accept terms,
   so a public website cannot load it for its visitors.
7. Write the result into the project's `wiki/models.md`: name, exact repository and commit or version,
   license, size, the date you checked, and the reason for the choice.

## Signs of an outdated suggestion

| Often suggested | Released | Current replacement (2026-11-26) |
|---|---|---|
| YOLOv5, YOLOv8, YOLO11 | 2020 to 2024 | YOLO26 (January 2026), or RF-DETR for a permissive license |
| Stable Diffusion 1.5, SDXL | 2022, 2023 | FLUX.3 Image Klein, FLUX.2 klein 4B, Z-Image (2025 to 2026); SD 1.5 only for very weak computers |
| Llama 2, Llama 3, Mistral 7B, GPT-2 for chat | 2019 to 2024 | Qwen3.5 (0.8B to 9B) or Gemma 4 (E2B, E4B, 12B) |
| BERT, DistilBERT for classifying text | 2018, 2019 | an embedding model (EmbeddingGemma 2) plus a small classifier, or a small language model with a prompt |
| CLIP ViT-B/32 | 2021 | SigLIP 2 |
| all-MiniLM-L6-v2 for search | 2021 | EmbeddingGemma 2 (MiniLM is still fine where a 23 MB download matters) |
| Whisper large-v2 | 2022 | Whisper large-v3 turbo, Qwen3-ASR, Moonshine for small English models |
| TensorFlow.js models, Teachable Machine exports | before 2023 | ONNX models with ONNX Runtime Web or Transformers.js |
| Hugging Face AutoTrain | 2023 | Unsloth, ai-toolkit or Ultralytics, depending on the model |

Other warning signs: a tutorial that uses `tensorflowjs_converter`, `ultralytics.hub`, ONNX Runtime
Web training, MediaPipe LLM Inference, or a model card whose last change is more than two years old.

## When newer is not better

- The browser version matters more than the benchmark: Depth Anything V2 Small runs in a browser today,
  newer depth models (Depth Anything 3, Depth Pro 2) do not yet.
- Download size matters for visitors: a 30 MB model that loads in seconds may serve a website better
  than a 2 GB model that is slightly more accurate.
- A model the student's data was already labelled for, or one the class uses together, may be worth
  keeping.

Write the reason into `wiki/decisions/` when an older model wins.
