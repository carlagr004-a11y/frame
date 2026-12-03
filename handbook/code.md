# Working code to start from

Agents write model code from memory, with old library versions and made-up function names. These
files ran in a browser (marked "tested") or come from code that does in AI Showcase. Copy and adapt
them instead of writing from scratch, and keep the exact versions in their import addresses.

## Examples: one HTML file each

In `examples/`. Open them with `node tools/serve.mjs handbook/examples`, then http://localhost:8000.
They are unstyled on purpose.

| File | Shows | Model, size | Tested 2026-11-26 |
|---|---|---|---|
| `chat.html` | chat with a system prompt, streamed | Qwen3.5 0.8B, WebLLM, about 1.6 GB | from AI Showcase with Qwen3 0.6B; not run with Qwen3.5 here |
| `agent.html` | the agent loop with two tools | Qwen3.5 2B | from AI Showcase with Qwen3 1.7B; not run with Qwen3.5 2B here |
| `map-agent.html` | an agent that moves a map and finds places | Qwen3.5 2B, Leaflet | loop and tools tested with Qwen3 1.7B; 0.8B too small |
| `ask-documents.html` | answers from your own texts (RAG) | Qwen3.5 0.8B | from AI Showcase with Qwen3 0.6B |
| `live-data.html` | open data in the prompt | Qwen3.5 0.8B | from AI Showcase with Qwen3 0.6B |
| `code-writer.html` | a model writes a web page, shown in a sandbox | Qwen3.5 2B | from AI Showcase with Qwen2.5 Coder |
| `search-by-meaning.html` | search texts by meaning | MiniLM, 23 MB | tested |
| `translate.html` | translation | Opus-MT en-de, about 110 MB | tested |
| `detect-objects.html` | your own YOLO26 export | your `best.onnx` | tested with yolo26n |
| `sort-pictures.html` | categories from a few examples | SigLIP 2 base, 95 to 190 MB | tested |
| `describe-picture.html` | a caption for a picture | Florence-2 base, about 250 MB | tested |
| `read-text.html` | text in a picture | Tesseract.js 7 | tested |
| `depth.html` | depth from one picture | Depth Anything V2 Small, 27 MB | tested |
| `speech.html` | speech to text, text to speech | Whisper base, about 80 MB | tested |

The language-model examples need WebGPU and at least 2 GB of free browser storage; a browser that
gives the page less (Chrome gives a share of the free disk) stops the download.

## Snippets: modules to import

In `snippets/`. Copy a file into `site/` (or a `site/lib/` folder) and import it.

| File | For |
|---|---|
| `worker-rpc.js` | calling a Web Worker like a function, with progress messages |
| `transformers-worker.js` | a worker that runs any Transformers.js task, WebGPU with fallback (uses worker-rpc.js) |
| `device.js` | WebGPU, 16-bit support, memory, phone or not, storage quota, a model size to suggest |
| `download-cache.js` | your own model files with progress, cached, large files in parts |
| `llm-webllm.js`, `llm-webllm-worker.js` | a chat model on the graphics card with WebLLM |
| `llm-wllama.js` | your own GGUF model, with a LoRA adapter you can switch on and off |
| `llm-local-server.js` | a larger model in Ollama or LM Studio on the visitor's computer |
| `llm-chrome.js` | Chrome's built-in model, no download |
| `llm-text.js` | thinking tags, code blocks and JSON in model replies |
| `agent.js`, `agent-tools.js` | the agent loop, the tool-call parser, ready tools (weather, places, Wikipedia, artworks, OpenStreetMap) |
| `vectors.js` | similarity, nearest neighbours, a 2D map of embeddings |
| `rag.js` | splitting texts, retrieval without a model, prompts for answers from passages |
| `classifier.js` | a small layer trained in the browser on embeddings |
| `yolo.js` | YOLO26 letterboxing, decoding both heads, NMS, masks, pose keypoints |
| `markdown-safe.js` | showing a model's Markdown formatted, without running anything it wrote |
| `sandbox.js` | running HTML or JavaScript a model wrote, without access to your site |
| `media.js` | camera, frame loop, microphone recording, audio for speech models, speech output |
| `files.js` | drag and drop, saving results, resizing pictures, reading and writing a folder |
| `zip.js` | writing and reading ZIP files, for datasets and results |

The pure functions (agent parser and loop, vectors, classifier, ZIP, RAG, YOLO decoding, text helpers)
passed unit tests in Node on 2026-11-26.
