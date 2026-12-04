# Models

Every model the project uses or tested, including ones that were dropped and why.

| Model | Repository and version or commit | Task | Runs in | Size | License | Checked on | Why this one |
|---|---|---|---|---|---|---|---|
| YOLO26n (chosen) | Ultralytics/YOLO26, `yolo26n.pt`; exported to `site/models/yolo26n.onnx` on 2026-12-04 with Ultralytics 8.4.220, torch 2.15.0+cpu, onnx 1.23.2 | object detection, 80 everyday classes | browser, ONNX Runtime Web 1.31.1 | 5.3 MB `.pt`; 9.9 MB ONNX | AGPL-3.0 | 2026-12-04 | small and fast enough for phones; matches the Colab work; closed vocabulary, so buildings need manual correction |
| YOLO26m (tested in Colab) | Ultralytics/YOLO26, `yolo26m.pt` | object detection | Colab, Ultralytics 8.4.215 | 44.3 MB | AGPL-3.0 | 2026-12-03 | fast and accurate on the five test photos; heavier than needed for the first browser version |
| Florence-2-base (tested in Colab) | microsoft/Florence-2-base | dense region captions and object detection | Colab, transformers 4.49.0 | 463.2 MB | MIT | 2026-12-03 | rich labels, but boxes often covered the whole building; not used for placement analysis |
| Grounding DINO tiny (tested in Colab) | IDEA-Research/grounding-dino-tiny | open-vocabulary object detection | Colab, transformers 4.53.3 | 689.4 MB | Apache-2.0 | 2026-12-03 | best results for balconies, arches, columns and doorways; not a simple browser component |
| all-MiniLM-L6-v2 (test page) | Xenova/all-MiniLM-L6-v2 | sentence similarity | browser, Transformers.js 4.3.2 | 23.0 MB quantized | Apache-2.0 | 2026-12-03 | only checks that models run; remove it when the test page is replaced |
| RF-DETR nano (candidate, not chosen) | onnx-community/rfdetr_nano-ONNX | object detection | browser, Transformers.js | 108.1 MB fp32; 25.0 MB q4 | Apache-2.0 | 2026-12-03 | permissive alternative; browser support unverified, so not chosen for a 2-3 week deadline |
| OWLv2 base (candidate, later) | Xenova/owlv2-base-patch16-ensemble | open-vocabulary detection | browser, Transformers.js | 614.4 MB fp32; 155.3 MB quantized | Apache-2.0 (base model) | 2026-12-03 | possible later architecture mode; too heavy for the first phone-friendly version |
