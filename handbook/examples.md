# Example projects

## Gaze Analyst (a trained detector on a website)

https://github.com/jelenamaot/gaze-analyst, by a student of an earlier semester. It looks for visual
markers of the male gaze in Western paintings.

- The model: YOLO26n, fine-tuned with Ultralytics on more than 540 paintings labelled in Label Studio
  with outlines, exported to YOLO format, split 80 to 20 into training and validation, trained on a
  Mac's graphics cores (MPS).
- Eleven classes, such as "averted gaze" or "lowered head", with German names stored in the model.
- The export: `best.onnx`, 9.8 MB, with the end-to-end head (output 1 x 300 x 6), committed next to the
  page.
- The website: one HTML page and one script. ONNX Runtime Web runs the model on WebAssembly;
  detections above a threshold of 0.25 appear as boxes, with texts per class and per combination of
  classes that refer to Mulvey, Berger, Nochlin and Pollock.
- The framing: detections are "hypotheses to be read critically", and the page says so.

What a new project can do better with the handbook: run the model in a worker so the page does not
freeze, try WebGPU first, keep the PyTorch file (`best.pt`) out of the published folder, publish the
code under AGPL-3.0 as YOLO26 requires, and let visitors adjust the threshold per class.

## AI Showcase (many models, one site)

https://miroleon.github.io/ai-showcase/, the teacher's project. Each demo page runs a different model
in the browser: YOLO26 detection, segmentation, pose and depth, chat models, speech, OCR, translation,
image generation, and training small models in the browser. Try the demo closest to your idea to see
what a model can do on your own device before you build. Its wiki follows the same pattern as this
repository, and most of this handbook comes from the problems it met.

## Systems of several parts

`pipelines.md` sketches projects that chain models and ordinary code: a map guide with a small agent,
a painting guide from a reference picture, an archive you can talk to, a sound piece, a camera
installation, a collection sorter. `examples/map-agent.html` is a working start for the map guide.

## More directions

- A classifier for a collection: sort photos of building facades by style, trained on SigLIP 2
  embeddings in minutes (`training/classifiers.md`).
- A chat guide that answers in the voice of an exhibition, fine-tuned from Qwen3.5 0.8B and running
  as a GGUF file in wllama (`training/language-models.md`).
- An image LoRA trained on your own drawings, with a site that shows the base model and the LoRA side by
  side for the same prompts and seeds (`training/image-loras.md`).
- A webcam piece that reacts to hand or body poses with MediaPipe.
