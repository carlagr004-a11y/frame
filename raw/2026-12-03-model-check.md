# Model check, 2026-12-03

Sources are the Hugging Face API, queried on 2026-12-03. This note records what was checked before
choosing YOLO26n. It is a source note and should not be edited later; add a new dated note instead.

## Queries

```text
GET https://huggingface.co/api/models?search=YOLO26&sort=trendingScore&limit=10&expand[]=createdAt&expand[]=downloads
GET https://huggingface.co/api/models?search=rfdetr&sort=trendingScore&limit=10&expand[]=createdAt&expand[]=downloads
GET https://huggingface.co/api/models?search=owlv2&sort=trendingScore&limit=10&expand[]=createdAt&expand[]=downloads
GET https://huggingface.co/api/models/Ultralytics/YOLO26
GET https://huggingface.co/api/models/onnx-community/rfdetr_nano-ONNX
GET https://huggingface.co/api/models/Xenova/owlv2-base-patch16-ensemble
GET https://huggingface.co/api/models/microsoft/Florence-2-base
GET https://huggingface.co/api/models/IDEA-Research/grounding-dino-tiny
GET https://huggingface.co/api/models/Xenova/all-MiniLM-L6-v2
GET https://huggingface.co/api/models/<id>/tree/main?recursive=true
```

## Results

- **Ultralytics/YOLO26**: created 2026-01-26, 29,060 downloads, license `agpl-3.0`, not gated.
  `yolo26n.pt` 5.5 MB; `yolo26m.pt` 44.3 MB. Still the current YOLO family; no newer official YOLO
  release appeared in the search.
- **onnx-community/rfdetr_nano-ONNX**: license `apache-2.0`, not gated, created 2025-07-24.
  `onnx/model.onnx` 108.1 MB; `onnx/model_q4.onnx` 25.0 MB. A permissive alternative, but the
  handbook marks browser support as unverified.
- **Xenova/owlv2-base-patch16-ensemble**: base model `google/owlv2-base-patch16-ensemble` (Apache-2.0);
  the Xenova repository does not state a license field. `onnx/model.onnx` 614.4 MB;
  `onnx/model_quantized.onnx` 155.3 MB. Current for open-vocabulary detection but heavy.
- **microsoft/Florence-2-base**: license `mit`, not gated, model.safetensors 463.2 MB.
- **IDEA-Research/grounding-dino-tiny**: license `apache-2.0`, not gated, model.safetensors 689.4 MB.
- **Xenova/all-MiniLM-L6-v2**: license `apache-2.0`, not gated, `onnx/model_quantized.onnx` 23.0 MB.

## Conclusion

YOLO26n remains the practical browser choice for the core version: small, fast, and consistent with
the student's Colab experiments. AGPL-3.0 is accepted. Architecture detection is deferred because the
open-vocabulary alternatives are 18 to 60 times larger and not verified in the browser.
