# Browser tests of the examples and the test page, 2026-11-26

Run in the Claude desktop app's built-in Chromium on a Mac mini (Apple M4 Pro), served with
`node tools/serve.mjs`. Kept as found; do not edit.

| Page | Result |
|---|---|
| `site/` test page | WebGPU with shader-f16 reported, deviceMemory 16, 12 threads, quota about 1.4 GB; MiniLM similarity 0.65 in 225 ms on WebGPU, 28 ms with `?wasm` (model cached); console clean |
| `depth.html` | coffee example done in 1.6 s |
| `search-by-meaning.html` | "clothes for cold weather" ranks the wool coat (0.37) and the gloves (0.32) first |
| `translate.html` | Opus-MT: "Das Museum öffnet um zehn Uhr. Bitte lassen Sie Ihren Mantel und Ihre großen Taschen in der Garderobe." in 250 ms; the browser translator stayed at "Waiting for the browser" |
| `describe-picture.html` | Florence-2 base, after about 40 s of download: "A cup of coffee and a spoon on a saucer." |
| `speech.html` | Whisper base transcribed the 1961 sample in 2.5 s, word for word |
| `read-text.html` | a generated two-line sign read exactly, confidence 95, with the default language data from the CDN |
| `detect-objects.html` | yolo26n.onnx from AI Showcase with its class names: cup 75%, dining table 72%, spoon 61%, in 20 ms |
| `sort-pictures.html` | SigLIP 2 base on WebGPU; three red-disc and three blue-stripe examples; a new red disc sorted as A with similarities 1.00, 0.99, 0.98 |
| `map-agent.html` with Qwen3.5 0.8B | Nominatim found Gwangjang Market; the model then repeated the same call five times, also after the repeat guard answered; asked about the weather, it called a function named "function_name" |
| `map-agent.html` with Qwen3 1.7B | called show_place, then nearby with "amenity=cafe"; Overpass answered HTTP 502; the error went back to the model as a result (the user clicked in the tab during this run, so later steps are not clean) |

Not run: `chat.html`, `agent.html`, `ask-documents.html`, `live-data.html`, `code-writer.html` with
their Qwen3.5 models, and `map-agent.html` with Qwen3.5 2B: the browser allowed this address about
1.2 GB of storage, less than Qwen3.5 2B needs. The same pages ran in AI Showcase with Qwen3 0.6B,
Qwen3 1.7B and Qwen2.5 Coder 1.5B.

Versions found the same day: maplibre-gl 6.19.0, leaflet 1.9.4, marked 18.3.0 (18.1.1 used, as in
AI Showcase), WebLLM 0.2.89 lists Qwen3.5-0.8B, 2B, 4B and 9B and gemma-4-E2B-it builds,
onnx-community/siglip2-base-patch16-224-ONNX (vision_model at 95 MB for 8 bits, 186 MB for 16 bits).
