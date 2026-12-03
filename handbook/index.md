# Handbook index

Lessons from building AI websites that run models in the browser, mostly from the
[AI Showcase](https://miroleon.github.io/ai-showcase/) project and from student projects such as
[Gaze Analyst](https://github.com/jelenamaot/gaze-analyst). Each page says when its facts were
checked. Read the page for a task before starting it.

## Planning

- [workflow.md](workflow.md): from an idea to a published site, the questions to ask at the start,
  and what "finished" means
- [working-with-agents.md](working-with-agents.md): how students and agents work together, Git in
  short, what to do when stuck
- [examples.md](examples.md): Gaze Analyst, AI Showcase and other projects, as patterns to learn from
- [design.md](design.md): getting the design from the student, generic AI layouts to avoid, what stays
  fixed (contrast, keyboard, phones)

## Models

- [choosing-models.md](choosing-models.md): how to find the current model for a task and spot an
  outdated one
- [current-models.md](current-models.md): current picks per task, for the browser and for training,
  with licenses and check dates
- [ethics-and-licenses.md](ethics-and-licenses.md): consent, dataset rights, model licenses,
  labelling AI output

## Working code

- [code.md](code.md): the single-file examples in `examples/` and the importable modules in
  `snippets/`, what each does and whether it was tested

## Building the website

- [setup.md](setup.md): Git, Node.js, Python with uv, an editor, a GitHub account, on Windows, macOS
  and Linux
- [browser-ai.md](browser-ai.md): runtimes (Transformers.js, ONNX Runtime Web, WebLLM, wllama),
  WebGPU and WebAssembly, workers, downloads and caching, memory limits
- [website.md](website.md): files, what every AI page needs, showing results, accessibility
- [agents.md](agents.md): language models that call tools on the page or web services; which small
  models manage it
- [data-and-maps.md](data-and-maps.md): maps, OpenStreetMap places, open data APIs, GeoJSON
- [pipelines.md](pipelines.md): several models plus ordinary code in one system; JavaScript or Python
- [github-pages.md](github-pages.md): publishing, size limits, where model files live
- [testing.md](testing.md): checks before calling something finished
- [troubleshooting.md](troubleshooting.md): errors seen before and their fixes
- [writing.md](writing.md): plain text for the website and README

## Training

- [training/overview.md](training/overview.md): which kind of training fits which goal, and where to
  run it
- [training/datasets.md](training/datasets.md): collecting, labelling, captioning, splitting and
  documenting data
- [training/vision-yolo.md](training/vision-yolo.md): detection, segmentation, pose or classes with
  YOLO26, from labels to the browser
- [training/classifiers.md](training/classifiers.md): sorting pictures into your own categories
  without a full training run
- [training/language-models.md](training/language-models.md): fine-tuning a small language model and
  running it in the browser
- [training/image-loras.md](training/image-loras.md): training a picture style or subject as a LoRA
