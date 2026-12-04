"""Compare YOLO26n PyTorch and ONNX detections on one public test picture.

    training\\.venv\\Scripts\\python.exe training\\verify-export.py
"""

from pathlib import Path

from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent.parent
IMAGE = ROOT / "handbook" / "examples" / "assets" / "coffee.jpg"

MODELS = {
    "PyTorch": ROOT / "training" / "export" / "yolo26n.pt",
    "ONNX": ROOT / "site" / "models" / "yolo26n.onnx",
}

for name, path in MODELS.items():
    model = YOLO(str(path))
    result = model.predict(str(IMAGE), conf=0.25, verbose=False)[0]
    print(f"\n{name}: {len(result.boxes)} detections")
    for box in result.boxes:
        label = model.names[int(box.cls[0])]
        confidence = float(box.conf[0])
        coordinates = [round(value, 1) for value in box.xyxy[0].tolist()]
        print(f"  {label:15s} {confidence:.3f}  {coordinates}")
