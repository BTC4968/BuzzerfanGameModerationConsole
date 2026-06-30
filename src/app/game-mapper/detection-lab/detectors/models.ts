import { CocoSsdDetector } from './coco-ssd.detector';
import { DetectorOption } from './detector';
import { YoloDetector } from './yolo.detector';

// COCO class indices for the two things we track. A football fine-tuned model
// will have its own class layout - change the map when you swap the weights in.
const COCO_CLASS_MAP = { 0: 'person', 32: 'sports ball' } as const;
const COCO_MIN_SCORE = { person: 0.3, 'sports ball': 0.2 } as const;

// The dropdown options. YOLO entries expect their .onnx file under
// src/assets/models/ (served at /assets/models/); selecting one before the file
// exists surfaces a load error in the UI.
export const DETECTOR_OPTIONS: readonly DetectorOption[] = [
  {
    id: 'coco-ssd',
    label: 'COCO-SSD (MobileNet v2)',
    description: 'TF.js, in-browser. Fast baseline; weak on the ball (uses tiling).',
    create: () => new CocoSsdDetector(),
  },
  {
    id: 'yolov8n',
    label: 'YOLOv8n',
    description: 'ONNX Runtime Web (WebGPU). Needs /assets/models/yolov8n.onnx',
    create: () =>
      new YoloDetector({
        modelUrl: '/assets/models/yolov8n.onnx',
        classMap: { ...COCO_CLASS_MAP },
        minScore: { ...COCO_MIN_SCORE },
      }),
  },
  {
    id: 'yolo11n',
    label: 'YOLO11n',
    description: 'ONNX Runtime Web (WebGPU). Needs /assets/models/yolo11n.onnx',
    create: () =>
      new YoloDetector({
        modelUrl: '/assets/models/yolo11n.onnx',
        classMap: { ...COCO_CLASS_MAP },
        minScore: { ...COCO_MIN_SCORE },
      }),
  },
];

export const DEFAULT_DETECTOR_ID = 'coco-ssd';
