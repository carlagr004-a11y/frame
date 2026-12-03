# Current models per task

Checked on 2026-11-26 with the Hugging Face API, npm, PyPI and the tools' GitHub pages. Sources in
`sources/2026-11-26-model-and-tool-check.md`. Models change every few months: follow
`choosing-models.md` before relying on a row, and treat this page as out of date from February
2027 on.

"AI Showcase" marks models that the [AI Showcase](https://miroleon.github.io/ai-showcase/) site runs in
the browser, so its code is an example to copy; "(unverified)" means a browser build exists but no
project here has run it yet.

## Runtimes and tools (versions on 2026-11-26)

| Tool | Version | Use |
|---|---|---|
| Transformers.js (`@huggingface/transformers`) | 4.3.2 | most browser tasks: vision, speech, text, embeddings |
| ONNX Runtime Web (`onnxruntime-web`) | 1.31.1 | your own ONNX model, for example a YOLO26 export |
| WebLLM (`@mlc-ai/web-llm`) | 0.2.89 | chat models on WebGPU from a curated list |
| wllama (`@wllama/wllama`) | 4.0.0 | any GGUF language model, also with a LoRA adapter |
| MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) | 1.2.3 | hands, faces, body pose, live from the webcam |
| OpenCV.js (`@techstark/opencv-js`) | 5.0.0-release.1 | classic image processing: edges, contours, colour |
| Ultralytics (Python) | 8.4.220 | training and exporting YOLO26 |
| Unsloth (Python, plus Unsloth Desktop app) | 2026.11.12 | fine-tuning language and vision-language models |
| ai-toolkit (ostris) | commit 73c84b09 (2026-11-18) | training image LoRAs, with a web interface |
| OneTrainer | commit f958e527 (2026-11-17) | training image LoRAs, desktop interface |
| ComfyUI | v0.46.0 | running image models and LoRAs on your computer |
| Label Studio | 1.23.2 | labelling boxes, outlines, classes and text |
| PyTorch | 2.15.0 | under most Python training tools |

## In the browser

| Task | First choice | Other options | License |
|---|---|---|---|
| Find your own kinds of objects (boxes, outlines, poses) | YOLO26n or YOLO26s trained on your data, ONNX Runtime Web (AI Showcase) | RF-DETR nano or small (`onnx-community/rfdetr_nano-ONNX`, Transformers.js, unverified) | YOLO26 AGPL-3.0 (your site's code must then be AGPL too); RF-DETR Apache-2.0 |
| Find objects by typing their name | OWLv2 (`Xenova/owlv2-base-patch16-ensemble`, AI Showcase) | YOLOE-26 with classes fixed at export | Apache-2.0 |
| Click on something to cut it out | SAM 2.1 tiny (`onnx-community/sam2.1-hiera-tiny-ONNX`, unverified) | SlimSAM (AI Showcase, smaller, older) | Apache-2.0 |
| Depth (near and far) | Depth Anything V2 Small (`onnx-community/depth-anything-v2-small`, about 25 to 50 MB, AI Showcase) | YOLO26n-depth (metric, indoor) | Apache-2.0 (V2 Base and Large are non-commercial) |
| Remove the background | BEN2 (`onnx-community/BEN2-ONNX`, AI Showcase) | MODNet (portraits) | MIT; RMBG-2.0 and 3.0 are non-commercial and gated |
| Sort pictures into your own categories | SigLIP 2 embeddings plus a nearest-neighbour or small classifier (`training/classifiers.md`) | YOLO26n-cls fine-tuned | Apache-2.0; AGPL-3.0 |
| Describe a picture, answer questions about it | Qwen3-VL 2B (`onnx-community/Qwen3-VL-2B-Instruct-ONNX`, about 1.4 GB, AI Showcase) | Qwen3.5 0.8B (`onnx-community/Qwen3.5-0.8B-ONNX`, unverified); Gemma 4 E2B; Florence-2 for short captions (small, 2024) | Apache-2.0; Florence-2 MIT |
| Read text in pictures | PaddleOCR PP-OCRv5 | Tesseract.js 7 (printed text, weak on photos) | Apache-2.0 |
| Chat, rewrite, summarise | Qwen3.5 0.8B, 2B or 4B in WebLLM (AI Showcase) | Gemma 4 E2B; LFM3 1.7B (Transformers.js); your own GGUF in wllama | Apache-2.0; LFM license is free below USD 10 million revenue |
| An agent that calls tools (maps, search, page actions) | Qwen3.5 2B or 4B in WebLLM (`agents.md`) | Qwen3 1.7B (tested with tools); Chrome's built-in model; a local Ollama server for larger models. Qwen3.5 0.8B is too small for tools | Apache-2.0 |
| Search by meaning, cluster texts | EmbeddingGemma 2 (`onnx-community/embeddinggemma-2-ONNX`, unverified) | all-MiniLM-L6-v2 (23 MB, AI Showcase) | Apache-2.0 |
| Speech to text | Whisper base (AI Showcase) or large-v3 turbo (`onnx-community/whisper-large-v3-turbo`) | Moonshine (fast, English and some languages) | MIT |
| Text to speech | Kokoro 82M with `kokoro-js` 1.2.1 (AI Showcase) | | Apache-2.0 (the phonemizer is GPL-3.0) |
| Translation | Opus-MT, one model per language pair (AI Showcase) | the browser's own Translator API in Chrome and Edge | CC-BY-4.0 |
| Hands, faces, body pose from the webcam | MediaPipe Tasks Vision | YOLO26n-pose | Apache-2.0; AGPL-3.0 |
| Edges, lines, colour palette, contrast, composition grids | no model: OpenCV.js or a few lines of JavaScript (`pipelines.md`) | | |
| Make pictures | hard in a browser: Z-Image Turbo on WebGPU needs a 6.3 GB download and about a minute per picture on a fast laptop (AI Showcase). SD-Turbo (2.4 GB) is quicker and lower quality. | Show pictures made on your computer as a gallery instead | Apache-2.0; SD-Turbo Stability license |

Phones: an iPhone or a mid-range Android phone handles models up to about 1.5 GB of weights. Above
that, the page should say that the task needs a laptop.

## On your own computer (larger)

| Task | Picks | Needs |
|---|---|---|
| Chat and text | Qwen3.5 9B; Gemma 4 12B; Qwen3.8 27B (August 2026, Apache-2.0); Gemma 4 26B-A4B or 31B | at 4-bit, about 8 GB of graphics memory for 9B, 12 GB for 12B, 24 GB for 26B to 31B (a Mac can use about two thirds of its memory); run them in LM Studio or Ollama |
| Make pictures | FLUX.3 Image Klein (October 2026, 5.6 billion weights, FLUX Kommunity License, gated); FLUX.2 klein 4B (Apache-2.0); Z-Image Turbo (Apache-2.0); Qwen-Image 2.1 (Qwen research license) | 8 to 16 GB of graphics memory; run them in ComfyUI |
| Depth | Depth Anything 3 (Apache-2.0, Python) | any recent graphics card or a Mac |
| Segment anything by text | SAM 3 (Meta's SAM license, gated) | NVIDIA graphics card |

## Base models for training

| You want to train | Start from | Tool | Page |
|---|---|---|---|
| Your own object classes, outlines or poses | YOLO26n (fast, small) or YOLO26s (more accurate) | Ultralytics | `training/vision-yolo.md` |
| A language model that writes or answers your way | Qwen3.5 0.8B, 2B or 4B, or Gemma 4 E2B or E4B | Unsloth (notebook or Desktop app); MLX-LM on a Mac | `training/language-models.md` |
| A model that describes pictures your way | Qwen3.5 0.8B or 2B (vision notebooks), Gemma 4 E2B | Unsloth | `training/language-models.md` |
| A picture style or subject (image LoRA) | FLUX.2 klein base 4B (Apache-2.0) for most projects; FLUX.3 Image Klein base for the best results if its license suits you; Z-Image base (Apache-2.0, LoRAs also work with Z-Image Turbo) | ai-toolkit or OneTrainer | `training/image-loras.md` |
| A picture LoRA on a weak computer | Stable Diffusion 1.5 (2022), only when nothing else runs | OneTrainer, kohya sd-scripts, or the AI Showcase workshop's browser trainer | `training/image-loras.md` |
