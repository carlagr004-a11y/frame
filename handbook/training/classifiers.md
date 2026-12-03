# Sorting pictures into your own categories

Checked on 2026-11-26.

When the task is "which of my categories does this picture belong to" (a facade style, a kind of
brushwork, a plant species), you often need no full training run. A pretrained model turns every
picture into an embedding: a list of numbers in which similar pictures have similar numbers. A tiny
classifier on top of the embeddings learns your categories from a few dozen examples, in seconds, even
in the browser.

## Option 1: embeddings and nearest neighbours (no training at all)

1. Compute an embedding for each example picture with SigLIP 2 (`onnx-community/siglip2-base-patch16-naflex-ONNX`
   or the larger `so400m` versions, Apache-2.0) in Transformers.js.
2. Store the embeddings with their category, for example in `site/models/examples.json`.
3. For a new picture, compute its embedding and find the most similar examples (cosine similarity). The
   category of the closest examples is the answer; their similarity is a confidence.

This works with 10 to 50 examples per category, and visitors can even add their own examples in the
page. It also shows why the model decided: display the nearest examples next to the answer.

SigLIP 2 also compares pictures with text ("a gothic facade", "a modernist facade") without any
examples ("zero-shot"). Try that first; it tells you whether your categories are visible to the
model at all.

## Option 2: a small trained layer on top

When nearest neighbours confuse categories, train a single layer (logistic regression) on the
embeddings. In Python with scikit-learn this takes seconds on any laptop; export the weights as JSON
(one matrix and one vector) and compute the result in JavaScript with a few lines. AI Showcase's
"Teach" page trains such a layer in the browser.

## Option 3: fine-tune YOLO26n-cls

For thousands of pictures, or categories that depend on fine detail, fine-tune a classifier:

```bash
uv run yolo train model=yolo26n-cls.pt data=training/data/my-classes imgsz=224 epochs=50
```

The data folder needs `train/<category>/*.jpg` and `val/<category>/*.jpg`. Export with
`format=onnx` and run it like the detector (`vision-yolo.md`), with a centre crop to 224 x 224 instead
of letterboxing. AGPL-3.0 applies.

## Which to choose

| Situation | Option |
|---|---|
| Under 50 examples per category, or visitors should add their own | 1 |
| Categories overlap and option 1 mixes them up | 2 |
| Thousands of examples, or the difference is in small details | 3 |
| You also need to know where in the picture something is | a detector instead (`vision-yolo.md`) |
