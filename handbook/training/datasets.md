# Preparing a dataset

Checked on 2026-11-26.

## Collecting

- Start with 20 to 50 examples and train once. The first result shows whether the idea works and what
  the data is missing, before you collect hundreds.
- Cover the variety the model will meet: lighting, sizes, angles, styles, backgrounds, skin tones,
  languages. A model learns what is common to your examples, including what you did not intend
  (every photo taken indoors, every subject facing left).
- Note source and license for every item (`../ethics-and-licenses.md`).
- Keep the data outside git, in `training/data/` (excluded by `.gitignore`), in a cloud folder, or as a
  private Hugging Face dataset. Write in `wiki/datasets.md` where it is.

## Labelling pictures

| Tool | Runs | Good for | Exports |
|---|---|---|---|
| Label Studio 1.23 | on your computer (`uvx label-studio start`), or as a Hugging Face Space | boxes, outlines (polygons), classes, text | YOLO, COCO, JSON, CSV |
| CVAT | in the browser at cvat.ai, or self-hosted | boxes, outlines, video | YOLO, COCO |
| makesense.ai | in the browser, nothing to install | boxes and polygons for small sets | YOLO |
| Roboflow | in the browser, free tier | boxes, outlines, with dataset versions and augmentation | YOLO and others |

Label consistently: one written rule per class ("lowered head: chin clearly below the line of the
shoulders"), kept in `wiki/datasets.md`. Unclear rules make unclear models. When two people label, have
both label the same twenty pictures first and compare.

## Captions for image LoRAs

- One `.txt` file with the same name next to each picture (`001.jpg`, `001.txt`).
- Start every caption with a made-up trigger word (`tkdprint`), then describe what the picture shows
  that you do not want the LoRA to learn as style: the subject, the setting, the colours if they vary.
  The LoRA ties what is not described to the trigger word.
- Captioning tools: CrossTag (https://miroleon.github.io/CrossTag/, in the browser, opens a folder and
  writes the `.txt` files), TagGUI, or a vision-language model such as Qwen3-VL for first drafts that
  you then correct.

## Text examples for language models

One example per line in a JSONL file, in the chat format that Unsloth and TRL read:

```json
{"messages":[{"role":"system","content":"You are the guide of a print museum."},{"role":"user","content":"What is a woodcut?"},{"role":"assistant","content":"A print made from a carved block of wood..."}]}
```

Writing good question and answer pairs is harder than captioning photos. Collect real questions
first; write answers in the voice you want; 100 good examples teach more than 1,000 careless ones.

## Splitting

Keep 10 to 20 percent of the data out of training as a validation set, chosen at random but with every
class represented. Keep a few more examples as a final test that nobody looks at while tuning
settings. Pictures of the same object or scene go into the same split; otherwise the validation score
is too optimistic.

## Documenting

Fill in `wiki/datasets.md` with: what the data shows, how it was collected and labelled, by whom,
sources and licenses, consent, known gaps, the split. If you publish the dataset on Hugging Face, the
same text becomes its dataset card ("Datasheets for Datasets" by Gebru and others lists the questions).
