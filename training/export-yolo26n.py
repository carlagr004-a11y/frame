"""Export YOLO26n to ONNX for FRAME and copy it into site/models/.

Run from the project root with the training environment:

    training\\.venv\\Scripts\\python.exe training\\export-yolo26n.py

Settings follow handbook/training/vision-yolo.md: format onnx, nms=False (end-to-end head,
shape [1, 300, 6]), imgsz 640. Ultralytics 8.4.220, torch 2.15.0.
"""

import json
import os
import shutil
from pathlib import Path

from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "training" / "export"
OUT = ROOT / "site" / "models"

WORK.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

os.chdir(WORK)

model = YOLO("yolo26n.pt")
exported = Path(model.export(format="onnx", nms=False, imgsz=640))
print(f"Exported: {exported} ({exported.stat().st_size / 1e6:.1f} MB)")

target = OUT / "yolo26n.onnx"
shutil.copy2(exported, target)

classes = {str(index): name for index, name in model.names.items()}
(OUT / "classes.json").write_text(
    json.dumps(classes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)

print(f"Copied to: {target}")
print(f"Classes: {len(classes)}")
