# 0001: Colab comparison of YOLO26, Florence-2 and Grounding DINO

Date: 2026-11-19 (notebook runs); inspected 2026-12-03

## Goal

Compare three pretrained vision models for finding the main subject and architectural elements in
five photographs, then test a rule-based main-subject heuristic and a Rule of Thirds metric. The
result should show which parts can move to the browser and which need a different approach.

## Data

Five private test photographs, not published: a cow, a modern building with a person, a kingfisher, a
person against a wall, and an ancient stone building. No training labels. See `wiki/datasets.md`.

## Base model and tool

- YOLO26m, Ultralytics 8.4.215, PyTorch 2.14.1+cu130, Google Colab GPU.
- Florence-2-base, transformers 4.49.0, Google Colab GPU.
- Grounding DINO tiny, transformers 4.53.3, Google Colab GPU.

The original notebook is `Copy_of_Untitled0.ipynb` (24 MB with embedded images, kept private). It was
attached to the session; it is not committed because it contains images whose rights are not confirmed.

## Settings

- YOLO: `conf=0.25`, default image size 640.
- Florence-2: tasks `<DENSE_REGION_CAPTION>` and `<OD>`, `max_new_tokens=1024`, `num_beams=3`.
- Grounding DINO: `box_threshold` 0.30 to 0.35, `text_threshold=0.25`, one short prompt per photo
  (for example `"cow. rock. grass. trees."`).
- Main-subject heuristic: 0.45 confidence + 0.20 size + 0.15 centre proximity + 0.20 semantics;
  background labels are penalised, subject labels boosted, boxes over 70% of the frame are reduced.
- Rule of Thirds: distance from the subject box centre to the nearest third intersection, divided by
  the image diagonal.

## Hardware and time

Google Colab GPU. The notebook reports about 28.5 ms YOLO inference per image after warm-up, plus
model loading and upload time. Florence-2 and Grounding DINO are much slower and use hundreds of
megabytes of weights.

## Results

| Photograph | YOLO26m | Florence-2-base | Grounding DINO tiny | Heuristic subject | RoT distance |
|---|---|---|---|---|---|
| Cow in a field | cow 0.936 | "Charolais bull in black and white"; false chair | cow 0.917; rock 0.842; grass 0.545 | cow 0.802 | 0.1264 (top-right) |
| Modern building and person | person 0.827; backpack 0.295 | building box covering about 98% of the frame; windows; person; backpack | modern building 0.755; person 0.675; balconies 0.519/0.509 | modern building 0.659; person 0.630 | 0.1654 (top-left) |
| Kingfisher | bird 0.950 | "Eurasian kingfisher" | bird 0.951; branch 0.762 | bird 0.876 | 0.0700 (bottom-left) |
| Person against a wall | person 0.942 | man; trousers | person 0.830; wall 0.715; vertical shadows 0.431 | person 0.880 | 0.1111 (bottom-right) |
| Ancient stone building | no detections | building box covering the frame; dense caption empty | arches 0.423/0.358; ancient stone building 0.433; walls 0.362; fixed run found doorway 0.492 and arch 0.497 | ancient stone building 0.614 | 0.1656 (top-right) |

## Findings

1. YOLO26m is fast, compact and precise for the 80 everyday classes. It has no concept of a building,
   arch, balcony, column or facade. On the ancient building it found nothing.
2. Florence-2 gives the richest descriptions, but its boxes often cover the whole building. A box that
   fills 98% of the frame is useless for judging placement.
3. Grounding DINO tiny is the strongest of the three for architecture when given short, specific
   prompts. It still returns duplicate and overlapping boxes, and occasional false positives.
4. The heuristic picks plausible subjects on all five photos. The modern building versus person choice
   is arguable, which is why the interface needs a visible correction step.
5. The RoT distances range from 0.0700 to 0.1656. They are useful for comparing photos, but a centred
   subject sits about 0.167 from every intersection, so a low score must not pretend that centring is
   always wrong.

## Bugs found

- In the visualisation cell, the distance formula is wrong: the second term is missing its square and
  the square root is missing. The data table is correct; only the title on the image is wrong.
- In the first architecture run, the prompt key `"13.32.59"` matched the bird photo
  `"13.32.593"` because it was a substring. The later "fixed version" used exact filenames.
- Cells 9, 12 and 14 repeat the Florence experiment with different tasks; the notebook is exploratory,
  not a clean script. The cleaned version should keep only the final choices.

## Next

- Port the corrected heuristic and RoT maths to JavaScript.
- Use YOLO26n in the browser, with tap-to-correct for buildings and failed detections.
- Do not port the bugs; keep the original notebook private as evidence.
- Revisit architecture detection later with OWLv2 or a custom detector.
