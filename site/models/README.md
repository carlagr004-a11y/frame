# Model files

`yolo26n.onnx` (9.9 MB) and `classes.json` were exported on 2026-12-04 from Ultralytics
`yolo26n.pt` with Ultralytics 8.4.220, torch 2.15.0+cpu and onnx 1.23.2:

```python
model.export(format="onnx", nms=False, imgsz=640)
```

`nms=False` gives the end-to-end head, shape `[1, 300, 6]`: 300 rows of
`x1, y1, x2, y2, score, class` in 640-pixel input coordinates, no non-maximum suppression needed.
The exact steps are in `training/export-yolo26n.py`, and `training/verify-export.py` compares the ONNX
output with the PyTorch model.

YOLO26n © Ultralytics, AGPL-3.0. The site code is published under the same license. The model file is
under 100 MB; larger files belong on the Hugging Face Hub (`handbook/github-pages.md`).
