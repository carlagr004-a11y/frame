# %% [markdown]
# # FRAME: composition experiments (cleaned)
#
# This is the cleaned, code-only version of the Colab notebook used on 2026-11-19 to test
# three models on five photographs. It keeps only the final, useful pipeline:
#
# 1. YOLO26m for everyday objects (people, animals, things).
# 2. Grounding DINO tiny with one short prompt per photograph, for architecture.
# 3. A rule-based ranking of candidate main subjects.
# 4. Rule of Thirds distance for the chosen subject.
# 5. A drawing of the grid, subject box, nearest intersection and connecting line.
#
# What is different from the original notebook:
# - Outputs and embedded images are removed; the photographs are private and are not in this file.
# - The visualisation bug is fixed: the original printed a distance with a missing square and a
#   missing square root. Here the distance is computed once and reused for the title.
# - Photographs are matched to prompts by exact filename, not by substring. The original sent the
#   bird photograph to the architecture prompt because "13.32.59" is part of "13.32.593".
# - Comments are in English and cells follow the order of the actual pipeline.
#
# Versions from the original run: Ultralytics 8.4.215, transformers 4.53.3,
# PyTorch 2.14.1+cu130, Google Colab GPU.
#
# Florence-2-base was also tested and dropped: its boxes often covered the whole frame, which is
# useless for judging where a subject sits. See `wiki/experiments/0001-colab-model-comparison.md`.

# %% [markdown]
# ## 1. Install the libraries

# %%
!pip install -q ultralytics==8.4.215 transformers==4.53.3 timm einops

# %% [markdown]
# ## 2. Choose the photographs
#
# The five original photographs are private and are not included. Upload your own, or replace this
# cell with a folder path. The prompts below are written for the original five; update them to match
# your files. The code stops with a clear message if a photograph has no prompt.

# %%
from pathlib import Path

from google.colab import files

uploaded = files.upload()
photo_paths = [Path(name) for name in uploaded.keys()]
print(f"{len(photo_paths)} photographs uploaded")

# %% [markdown]
# ## 3. YOLO26m: everyday objects
#
# YOLO knows 80 everyday classes. It has no concept of a building, arch or balcony, which is why the
# second model exists.

# %%
from ultralytics import YOLO

yolo = YOLO("yolo26m.pt")
yolo_results = yolo([str(path) for path in photo_paths], conf=0.25, verbose=False)

for result in yolo_results:
    name = Path(result.path).name
    print(f"\n{name}: {len(result.boxes)} detections")
    for box in result.boxes:
        label = yolo.names[int(box.cls[0])]
        confidence = float(box.conf[0])
        coordinates = [round(value, 1) for value in box.xyxy[0].tolist()]
        print(f"  {label:15s} {confidence:.3f}  {coordinates}")

# %% [markdown]
# ## 4. Grounding DINO tiny: objects named in words
#
# One short prompt per photograph works better than one long list for everything: the model then
# spends its attention on the things that are actually in that picture. Boxes below 0.35 confidence
# are discarded.

# %%
import torch
from PIL import Image
from transformers import AutoModelForZeroShotObjectDetection, AutoProcessor

model_id = "IDEA-Research/grounding-dino-tiny"
device = "cuda" if torch.cuda.is_available() else "cpu"

processor = AutoProcessor.from_pretrained(model_id)
dino = AutoModelForZeroShotObjectDetection.from_pretrained(model_id).to(device)
print(f"Grounding DINO loaded on {device}")

# %%
photo_prompts = {
    "WhatsApp Image 2026-11-19 at 13.33.005 (2).jpeg": "cow. rock. grass. trees.",
    "WhatsApp Image 2026-11-19 at 13.33.004 (2).jpeg": "modern building. balconies. person.",
    "WhatsApp Image 2026-11-19 at 13.32.593 (2).jpeg": "bird. branch.",
    "WhatsApp Image 2026-11-19 at 13.32.592 (2).jpeg": "person. wall. vertical shadows.",
    "WhatsApp Image 2026-11-19 at 13.32.59 (2).jpeg": "ancient stone building. arches. columns. walls.",
}

missing = [path.name for path in photo_paths if path.name not in photo_prompts]
if missing:
    raise ValueError(
        "No prompt for: " + ", ".join(missing)
        + ". Add each filename exactly as uploaded; do not match by substring."
    )

# %%
dino_results = {}
image_sizes = {}

for path in photo_paths:
    name = path.name
    prompt = photo_prompts[name]
    image = Image.open(path).convert("RGB")
    image_sizes[name] = image.size

    inputs = processor(images=image, text=prompt, return_tensors="pt").to(device)
    with torch.no_grad():
        outputs = dino(**inputs)

    processed = processor.post_process_grounded_object_detection(
        outputs,
        inputs.input_ids,
        box_threshold=0.35,
        text_threshold=0.25,
        target_sizes=[image.size[::-1]],
    )[0]

    labels = processed.get("text_labels")
    if not labels:
        labels = processed.get("labels", [""] * len(processed["boxes"]))

    detections = []
    for box, score, label in zip(processed["boxes"], processed["scores"], labels):
        detections.append(
            {
                "label": str(label),
                "confidence": float(score),
                "bbox": [float(value) for value in box.tolist()],
            }
        )

    dino_results[name] = detections

    print(f"\n{name}")
    print(f"prompt: {prompt}")
    for detection in detections:
        print(
            f"  {detection['label']:25s} {detection['confidence']:.3f}  "
            f"{[round(value, 1) for value in detection['bbox']]}"
        )

# %% [markdown]
# ## 5. Rank the candidate subjects
#
# The score is a ranking rule, not a measure of quality. It combines:
#
# - confidence (45%): how sure the model is;
# - size (20%): moderate boxes are preferred, boxes over 70% of the frame are reduced;
# - position (15%): nearer the centre of the frame scores higher;
# - semantics (20%): known subject labels are boosted, background labels are reduced.
#
# The winner is the main subject. The three strongest candidates are what the website will offer to
# the visitor when the guess is wrong.

# %%
import numpy as np

background_labels = ["grass", "sky", "wall", "vertical shadows", "trees"]
subject_labels = [
    "person", "bird", "cow", "animal", "rock", "stone", "branch",
    "arch", "balcony", "column", "monument", "statue", "facade", "window",
]

main_subjects = {}

for name, detections in dino_results.items():
    image_width, image_height = image_sizes[name]
    candidates = []

    for detection in detections:
        x1, y1, x2, y2 = detection["bbox"]
        box_width = x2 - x1
        box_height = y2 - y1

        center_x = (x1 + x2) / 2
        center_y = (y1 + y2) / 2

        area = (box_width * box_height) / (image_width * image_height) * 100

        norm_x = center_x / image_width
        norm_y = center_y / image_height
        distance_from_center = np.sqrt((norm_x - 0.5) ** 2 + (norm_y - 0.5) ** 2)

        label = detection["label"].lower()

        confidence_score = detection["confidence"]
        size_score = min(area / 20, 1)
        if area > 70:
            size_score *= 0.35
        position_score = max(0, 1 - distance_from_center / 0.707)
        semantic_score = 0.5
        if any(word in label for word in background_labels):
            semantic_score = 0.15
        if any(word in label for word in subject_labels):
            semantic_score = 1.0

        final_score = (
            0.45 * confidence_score
            + 0.20 * size_score
            + 0.15 * position_score
            + 0.20 * semantic_score
        )

        candidates.append(
            {
                "object": detection["label"],
                "confidence": round(confidence_score, 3),
                "area_percentage": round(area, 2),
                "position_x": round(norm_x, 3),
                "position_y": round(norm_y, 3),
                "final_score": round(final_score, 3),
                "bbox": detection["bbox"],
            }
        )

    candidates.sort(key=lambda candidate: candidate["final_score"], reverse=True)
    main_subjects[name] = candidates

    print(f"\n{name}")
    for rank, candidate in enumerate(candidates[:3], start=1):
        print(
            f"  {rank}. {candidate['object']:25s} "
            f"score {candidate['final_score']:.3f}  area {candidate['area_percentage']}%"
        )
    if candidates:
        print(f"  main subject: {candidates[0]['object']}")

# %% [markdown]
# ## 6. Rule of Thirds distance
#
# The frame is divided into thirds. For the chosen subject:
#
# - find its centre;
# - measure the distance from that centre to the nearest of the four intersections;
# - divide by the image diagonal, so photographs of different sizes are comparable.
#
# A value near 0 means the subject sits on an intersection. A centred subject is about 0.167 from
# every intersection. The measure describes placement; it does not say whether a centred
# composition is good or bad.

# %%
rot_rows = []

for name, candidates in main_subjects.items():
    if not candidates:
        continue

    subject = candidates[0]
    image_width, image_height = image_sizes[name]
    x1, y1, x2, y2 = subject["bbox"]

    center_x = (x1 + x2) / 2
    center_y = (y1 + y2) / 2

    intersections = {
        "top-left": (image_width / 3, image_height / 3),
        "top-right": (2 * image_width / 3, image_height / 3),
        "bottom-left": (image_width / 3, 2 * image_height / 3),
        "bottom-right": (2 * image_width / 3, 2 * image_height / 3),
    }

    distances = {
        point_name: float(np.hypot(center_x - point_x, center_y - point_y))
        for point_name, (point_x, point_y) in intersections.items()
    }

    nearest_intersection = min(distances, key=distances.get)
    diagonal = float(np.hypot(image_width, image_height))
    normalized_distance = distances[nearest_intersection] / diagonal

    rot_rows.append(
        {
            "photo": name,
            "main_subject": subject["object"],
            "center_x": round(center_x / image_width, 3),
            "center_y": round(center_y / image_height, 3),
            "nearest_intersection": nearest_intersection,
            "distance_pixels": round(distances[nearest_intersection], 2),
            "normalized_distance": round(normalized_distance, 4),
        }
    )

import pandas as pd

rot_table = pd.DataFrame(rot_rows)
rot_table

# %% [markdown]
# ## 7. Draw the report overlay
#
# Grid in yellow, subject box in red, subject centre and nearest intersection as dots, and a line
# between them. The title uses the same `normalized_distance` as the table above, so the two can
# never disagree.

# %%
import matplotlib.pyplot as plt
from PIL import ImageDraw


def draw_report(name, subject, normalized_distance):
    image = Image.open(name).convert("RGB")
    image_width, image_height = image.size
    draw = ImageDraw.Draw(image)

    for x in (image_width / 3, 2 * image_width / 3):
        draw.line([(x, 0), (x, image_height)], fill="yellow", width=3)
    for y in (image_height / 3, 2 * image_height / 3):
        draw.line([(0, y), (image_width, y)], fill="yellow", width=3)

    intersections = {
        "top-left": (image_width / 3, image_height / 3),
        "top-right": (2 * image_width / 3, image_height / 3),
        "bottom-left": (image_width / 3, 2 * image_height / 3),
        "bottom-right": (2 * image_width / 3, 2 * image_height / 3),
    }

    for point_x, point_y in intersections.values():
        draw.ellipse(
            [point_x - 6, point_y - 6, point_x + 6, point_y + 6],
            fill="cyan",
            outline="black",
        )

    x1, y1, x2, y2 = subject["bbox"]
    draw.rectangle([x1, y1, x2, y2], outline="red", width=4)

    center_x, center_y = (x1 + x2) / 2, (y1 + y2) / 2
    draw.ellipse(
        [center_x - 7, center_y - 7, center_x + 7, center_y + 7],
        fill="red",
    )

    nearest_name = min(
        intersections,
        key=lambda point_name: np.hypot(
            center_x - intersections[point_name][0],
            center_y - intersections[point_name][1],
        ),
    )
    point_x, point_y = intersections[nearest_name]
    draw.line([(center_x, center_y), (point_x, point_y)], fill="cyan", width=3)

    draw.text((10, 10), f"distance {normalized_distance:.4f}", fill="yellow")

    plt.figure(figsize=(10, 7))
    plt.imshow(image)
    plt.title(f"Rule of Thirds - {subject['object']} - {nearest_name}")
    plt.axis("off")
    plt.show()


for row, candidates in zip(rot_rows, main_subjects.values()):
    draw_report(row["photo"], candidates[0], row["normalized_distance"])

# %% [markdown]
# ## 8. Save the measurements

# %%
rot_table.to_csv("frame_composition_analysis.csv", index=False)
print("Saved frame_composition_analysis.csv")

# Uncomment in Colab to download the file:
# from google.colab import files
# files.download("frame_composition_analysis.csv")

# %% [markdown]
# ## Results from the original five photographs
#
# | Photograph | Main subject | Normalized distance | Area of frame |
# |---|---|---|---|
# | Cow in a field | cow | 0.1264 | 5.40% |
# | Modern building and person | modern building | 0.1654 | 98.40% |
# | Kingfisher | bird | 0.0700 | 15.61% |
# | Person against a wall | person | 0.1111 | 19.31% |
# | Ancient stone building | ancient stone building | 0.1656 | 96.65% |
#
# The two building boxes cover almost the whole frame. That is a property of the model, not of the
# composition, and the website must handle it honestly.
