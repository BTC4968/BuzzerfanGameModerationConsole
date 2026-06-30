# Detection Lab models

The Detection Lab is a **browser-only** object detector for the match clip — no
Python and no server inference at runtime. The model dropdown picks one of three
backends:

| Option | Backend | Weights |
| ------ | ------- | ------- |
| COCO-SSD (MobileNet v2) | TensorFlow.js (WebGL) | None — downloaded from the TF.js host at runtime |
| YOLOv8n | ONNX Runtime Web | `yolov8n.onnx` in this folder |
| YOLO11n | ONNX Runtime Web | `yolo11n.onnx` in this folder |

The YOLO detectors run on **WebGPU** when the browser supports it and fall back
to **WASM** automatically otherwise (`executionProviders: ['webgpu', 'wasm']` in
`detection-lab/detectors/yolo.detector.ts`). ONNX Runtime Web's `.wasm` assets
load from the jsDelivr CDN, so there is no copy step.

Files here are served at `/assets/models/`. They are large and are **not
committed to git** — add them yourself.

## Adding YOLOv8 / YOLO11

Exporting the weights is a one-time **offline** step (Ultralytics needs Python).
This never runs in the browser — only the resulting `.onnx` does:

```
pip install ultralytics
yolo export model=yolov8n.pt format=onnx imgsz=640 opset=12
yolo export model=yolo11n.pt format=onnx imgsz=640 opset=12
```

Drop the results here with these exact names (matched in
`detection-lab/detectors/models.ts`):

- `yolov8n.onnx`
- `yolo11n.onnx`

Reload the Detection Lab and pick the model from the dropdown.

## Football fine-tuned weights

For real accuracy, export a football-trained YOLO (e.g. a player/ball/referee
model from Roboflow Universe or SoccerNet) and update `classMap` for that option
in `detection-lab/detectors/models.ts` — COCO uses `0 = person` and
`32 = sports ball`, but a custom model's class indices will differ.
