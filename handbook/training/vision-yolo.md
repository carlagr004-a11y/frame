# Training YOLO26 on your own pictures

Checked on 2026-11-26 with Ultralytics 8.4.220. YOLO26 was released in January 2026 and is the current
YOLO. Agents often suggest YOLOv8 or YOLO11 from memory; use YOLO26.

## What it can learn

| Task | Weights to start from | Output |
|---|---|---|
| Detection | `yolo26n.pt`, `yolo26s.pt` | a box, class and score per object |
| Instance segmentation | `yolo26n-seg.pt` | a box plus an outline mask per object |
| Pose | `yolo26n-pose.pt` | a box plus 17 body keypoints (or your own keypoints) |
| Classification | `yolo26n-cls.pt` | the top classes for the whole picture |
| Oriented boxes | `yolo26n-obb.pt` | rotated boxes (plans, aerial photos) |

`n` (nano, about 10 MB as ONNX) runs fast in a browser and on phones. `s` (small, about 38 MB) is more
accurate and still fine on laptops. Larger sizes (m, l, x) are too heavy for most websites.

License: AGPL-3.0, also for models you train from it. Your website's code must be public under
AGPL-3.0 (add a `LICENSE` file with the AGPL text to the repository). If that does not fit, RF-DETR (Apache-2.0, `rfdetr` 1.12.1
on PyPI) is the alternative detector.

## 1. Data

Label in Label Studio, CVAT, makesense.ai or Roboflow (`datasets.md`) and export in YOLO format:

```text
training/data/my-dataset/
  data.yaml
  images/train/001.jpg ...
  images/val/101.jpg ...
  labels/train/001.txt ...
  labels/val/101.txt ...
```

`data.yaml`:

```yaml
path: .
train: images/train
val: images/val
names:
  0: averted gaze
  1: lowered head
```

Each label line is `class cx cy w h`, all between 0 and 1 relative to the picture. For a first test,
50 pictures per class are enough; for a usable model, a few hundred per class. Gaze Analyst used more
than 540 paintings for eleven classes.

## 2. Train

On your computer (`../setup.md` for uv and PyTorch):

```bash
cd training
uv venv --python 3.12
uv pip install ultralytics
uv run yolo train model=yolo26n.pt data=data/my-dataset/data.yaml epochs=100 imgsz=640
```

Add `device=0` for the first NVIDIA card, `device=mps` on a Mac. Without either, it trains on the
processor, which works for a test with a few epochs and is too slow for real training.

In Colab or Kaggle: switch the notebook to a GPU, upload the dataset as a ZIP (or load it from Google
Drive or Hugging Face), then

```python
!pip install ultralytics
from ultralytics import YOLO
model = YOLO("yolo26n.pt")
model.train(data="/content/my-dataset/data.yaml", epochs=100, imgsz=640)
```

Ultralytics' own Colab notebooks and the Ultralytics Platform (a web service that replaced Ultralytics
HUB, which closed in July 2026) are alternatives.

## 3. Read the results

Training writes to `runs/detect/train/` (or `segment`, `pose`, `classify`):

- `weights/best.pt`: the best model so far. Keep it; it is your trained model.
- `results.png`: loss curves (should fall) and mAP (should rise). If validation loss rises again while
  training loss keeps falling, the model is memorising; fewer epochs or more data help.
- `confusion_matrix.png`: which classes get mixed up. Often a sign of unclear labelling rules.
- `val_batch0_pred.jpg`: predictions on validation pictures. Look at these before trusting numbers.

mAP50-95 is the main score (0 to 1). Compare runs with the same validation set; numbers from different
datasets do not compare.

Write each run into `wiki/experiments/`.

## 4. Export for the browser

```python
from ultralytics import YOLO
import json
model = YOLO("runs/detect/train/weights/best.pt")
model.export(format="onnx", nms=False, imgsz=640)
json.dump(model.names, open("classes.json", "w"), ensure_ascii=False, indent=2)
```

`nms=False` exports the "end-to-end" head, which needs no extra step in JavaScript. The output then has
the shape `[1, 300, 6]`: 300 rows of `x1, y1, x2, y2, score, class`, in pixels of the 640 x 640 input.
Without `nms=False` the export has the classic head (`[1, 4 + classes, 8400]`), which needs
non-maximum suppression in your code.

Other tasks with `nms=False`: segmentation `[1, 300, 38]` plus mask prototypes `[1, 32, 160, 160]`;
pose `[1, 300, 57]` (box, score, class, then 17 keypoints as x, y, visibility).

Copy `best.onnx` and `classes.json` into `site/models/`. Check the export before building the page:
`uv run yolo predict model=best.onnx source=some-test-picture.jpg` must find the same objects as
`best.pt`.

## 5. Run it in the browser

ONNX Runtime Web, in a worker. The picture is scaled into a 640 x 640 square with grey bars
("letterboxing"), so shapes are not distorted, and the boxes are mapped back afterwards.

```js
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.mjs';

const SIZE = 640;
const hasWebGPU = !!(navigator.gpu && await navigator.gpu.requestAdapter());
const session = await ort.InferenceSession.create('./models/best.onnx', {
  executionProviders: hasWebGPU ? ['webgpu', 'wasm'] : ['wasm'],
});

function letterbox(bitmap) {
  const scale = Math.min(SIZE / bitmap.width, SIZE / bitmap.height);
  const w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
  const padX = Math.floor((SIZE - w) / 2), padY = Math.floor((SIZE - h) / 2);
  const ctx = new OffscreenCanvas(SIZE, SIZE).getContext('2d');
  ctx.fillStyle = 'rgb(114 114 114)'; // the grey Ultralytics trains with
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(bitmap, padX, padY, w, h);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  // RGBA bytes to three planes of floats between 0 and 1 (red plane, green plane, blue plane)
  const plane = SIZE * SIZE, input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    input[i] = data[i * 4] / 255;
    input[plane + i] = data[i * 4 + 1] / 255;
    input[2 * plane + i] = data[i * 4 + 2] / 255;
  }
  return { input, scale, padX, padY };
}

async function detect(bitmap, threshold = 0.25) {
  const { input, scale, padX, padY } = letterbox(bitmap);
  const feeds = { [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) };
  const out = (await session.run(feeds))[session.outputNames[0]].data;
  const boxes = [];
  for (let i = 0; i < 300; i++) {
    const [x1, y1, x2, y2, score, cls] = out.slice(i * 6, i * 6 + 6);
    if (score < threshold) continue;
    boxes.push({
      x: (x1 - padX) / scale, y: (y1 - padY) / scale,
      w: (x2 - x1) / scale, h: (y2 - y1) / scale,
      score, cls: Math.round(cls),
    });
  }
  return boxes; // in pixels of the original picture
}
```

Rare classes often need a lower threshold, common ones a higher; Gaze Analyst recommends 0.25 overall
and 0.35 to 0.45 for some classes. A slider per class lets visitors explore this.
