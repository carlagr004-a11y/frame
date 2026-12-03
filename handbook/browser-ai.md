# Running AI models in the browser

Checked on 2026-11-26. Most facts come from building the AI Showcase site
(https://miroleon.github.io/ai-showcase/), where each pattern on this page runs.

## Why in the browser

The visitor's device does the work. Nobody pays for a server, the site keeps working after the class
ends, and pictures or recordings never leave the visitor's computer. The costs: the visitor downloads
the model once (from megabytes to gigabytes), and a phone is slower than a laptop.

## Runtimes

| Runtime | Loads | Use it when |
|---|---|---|
| Transformers.js 4.3 | ONNX models from Hugging Face in its own format (tag `transformers.js`) | the task has a ready "pipeline": depth, segmentation, captions, speech, translation, embeddings, chat |
| ONNX Runtime Web 1.31 | any `.onnx` file | you trained and exported your own model (YOLO26, a classifier) and write the pre- and post-processing yourself |
| WebLLM 0.2 | chat models from its built-in list | a chat model on WebGPU with an OpenAI-style interface |
| wllama 4.0 | GGUF files, optionally a GGUF LoRA adapter | your own fine-tuned language model, exported to GGUF |
| MediaPipe Tasks | Google's task bundles | live hands, faces and body pose from the webcam |

Load them as JavaScript modules from a CDN, with an exact version:

```js
import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.mjs';
```

Avoid: TensorFlow.js for new work (maintenance only; Ultralytics removed its TF.js export), ONNX
Runtime Web's training API (deprecated since 1.20), MediaPipe LLM Inference (maintenance mode).

## WebGPU and WebAssembly

WebGPU lets the page use the graphics card and is often 5 to 20 times faster than WebAssembly, which
runs on the processor and works everywhere.

- WebGPU works in Chrome and Edge (Windows, macOS, ChromeOS, Android), Safari 26 (macOS, iOS, iPadOS),
  and Firefox on Windows and on Macs with Apple silicon. Linux support depends on the driver.
- Check with `if (navigator.gpu && await navigator.gpu.requestAdapter())`, and fall back to WebAssembly.
  In Transformers.js: `pipeline(task, model, { device: 'webgpu' })` or `device: 'wasm'`.
- Models in 16-bit or `q4f16` formats need the WebGPU feature `shader-f16`. Without it, use an `fp32`,
  `q4` or `q8` file of the same model. Check with `adapter.features.has('shader-f16')`.
- GitHub Pages cannot send the headers that multi-threaded WebAssembly needs, so WebAssembly runs on
  one thread there. That is slower, and fine for small models.

Tell the visitor which one runs ("Running on the graphics card" or "Running on the processor, which
is slower").

## One model, one worker

Run each model in a Web Worker: a separate thread with its own file (`worker.js`). The main page sends
it the input and receives the result as messages. Without a worker, the page freezes while the model
works, buttons stop responding, and the browser may offer to stop the page.

```js
// main.js
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
worker.postMessage({ type: 'run', image: imageBitmap });
worker.onmessage = (event) => { /* progress, result or error */ };
```

`snippets/worker-rpc.js` and `snippets/transformers-worker.js` have the full pattern with progress
messages and errors; `site/worker.js` is a short version.

## Downloads and caching

- Show the download size and the license before the first download, and start it on a click. A
  visitor on a phone plan may not want 400 MB.
- Show progress: Transformers.js reports it through the `progress_callback` option; for your own
  files, read the response stream and count bytes.
- Browsers keep downloads in the Cache API, so the second visit starts without the network.
  Transformers.js does this by itself. For your own files, use `caches.open()` and `cache.put()`.
- Do not trust `Content-Length` for the total size. GitHub Pages compresses `.onnx` and other files,
  and the header then gives the compressed size, while the stream delivers more bytes. AI Showcase's
  downloads broke on the live site this way but not locally.
- Chromium limits the size of one cache entry by the site's storage quota. On a laptop with a full
  disk, entries above about 256 MB failed. Models larger than that are stored in parts of 128 MB.
- Call `navigator.storage.persist()` once, so the browser keeps the files when the disk fills up.
- Pin the model version: load from a fixed commit (`revision` option in Transformers.js) so that a
  change on Hugging Face does not break your site.
- A class on one network shares one public address, and Hugging Face may answer many simultaneous
  downloads with error 429. Download before class, or one after another.

## Memory

- A 4-bit language model needs about 0.6 GB per billion weights, plus 0.5 to 2 GB while it runs.
- Phones close a tab that uses too much memory: keep phone models under about 1.5 GB.
- `navigator.deviceMemory` exists only in Chromium browsers and is rounded and capped (the in-app
  Chromium of a Mac reported 16 GB in November 2026; older versions stopped at 8), so it cannot tell a
  large computer from a medium one. Let visitors choose a larger model themselves, with its size shown.

## Model output is untrusted

A model can produce any text, including HTML or script. Insert it with `element.textContent = text`,
never with `innerHTML`. If you want formatted answers (Markdown), convert them with a library and an
allowlist of tags.
