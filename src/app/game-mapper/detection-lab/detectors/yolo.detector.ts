import type { InferenceSession, Tensor } from 'onnxruntime-web';

import { Detection, nms } from './box-utils';
import { Detector } from './detector';

// onnxruntime-web ships matching .wasm/.mjs assets. Rather than copy them into
// the build, point the runtime at the CDN build for the installed version.
const ORT_VERSION = '1.27.0';
const ORT_WASM_PATH = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;

export interface YoloConfig {
  /** URL of the exported .onnx model (e.g. /assets/models/yolo11n.onnx). */
  readonly modelUrl: string;
  /** Maps the model's class indices to our two object types; others are ignored. */
  readonly classMap: Record<number, Detection['object_type']>;
  /** Per-class confidence floor. */
  readonly minScore: Record<Detection['object_type'], number>;
  /** Square input size the model was exported with (Ultralytics default 640). */
  readonly inputSize?: number;
  /** IoU threshold for the per-class NMS applied to raw model output. */
  readonly iouThreshold?: number;
}

// Generic YOLOv8 / YOLO11 detector. Both export an identical output tensor
// ([1, 4+numClasses, anchors]), so one implementation drives both - only the
// model URL and class map differ.
export class YoloDetector implements Detector {
  private session: InferenceSession | null = null;
  private ort: typeof import('onnxruntime-web') | null = null;
  private inputName = 'images';
  private outputName = 'output0';

  private readonly inputSize: number;
  private readonly iouThreshold: number;
  private readonly pre = document.createElement('canvas');

  constructor(private readonly config: YoloConfig) {
    this.inputSize = config.inputSize ?? 640;
    this.iouThreshold = config.iouThreshold ?? 0.45;
    this.pre.width = this.inputSize;
    this.pre.height = this.inputSize;
  }

  async load(): Promise<void> {
    // Dynamic import keeps the ~MBs of ORT out of the bundle until a YOLO model
    // is actually selected (the COCO-SSD path never pays for it).
    const ort = await import('onnxruntime-web/webgpu');
    this.ort = ort;
    ort.env.wasm.wasmPaths = ORT_WASM_PATH;

    this.session = await ort.InferenceSession.create(this.config.modelUrl, {
      // Prefer WebGPU; fall back to (multi-threaded) WASM where it's unavailable.
      executionProviders: ['webgpu', 'wasm'],
      graphOptimizationLevel: 'all',
    });
    this.inputName = this.session.inputNames[0];
    this.outputName = this.session.outputNames[0];

    // Warm-up: the first inference compiles kernels and is far slower. Run one
    // on a blank tensor so the first real frame isn't janky.
    const warm = new ort.Tensor('float32', new Float32Array(3 * this.inputSize * this.inputSize), [
      1,
      3,
      this.inputSize,
      this.inputSize,
    ]);
    await this.session.run({ [this.inputName]: warm });
    warm.dispose();
  }

  dispose(): void {
    void this.session?.release();
    this.session = null;
  }

  async detect(video: HTMLVideoElement): Promise<Detection[]> {
    if (!this.session || !this.ort || video.readyState < 2) {
      return [];
    }

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const { tensor, scale, padX, padY } = this.preprocess(video, vw, vh);

    const output = await this.session.run({ [this.inputName]: tensor });
    tensor.dispose();

    const raw = this.decode(output[this.outputName], scale, padX, padY, vw, vh);

    // Per-class NMS so each player/ball is a single box.
    const persons = nms(
      raw.filter((d) => d.object_type === 'person'),
      this.iouThreshold,
    );
    const balls = nms(
      raw.filter((d) => d.object_type === 'sports ball'),
      this.iouThreshold,
    );
    return [...persons, ...balls];
  }

  // Letterbox the frame into a square inputSize canvas (preserve aspect, pad with
  // black), then pack RGB into a planar NCHW float tensor normalized to 0..1.
  private preprocess(
    video: HTMLVideoElement,
    vw: number,
    vh: number,
  ): { tensor: Tensor; scale: number; padX: number; padY: number } {
    const size = this.inputSize;
    const scale = Math.min(size / vw, size / vh);
    const newW = Math.round(vw * scale);
    const newH = Math.round(vh * scale);
    const padX = Math.floor((size - newW) / 2);
    const padY = Math.floor((size - newH) / 2);

    const ctx = this.pre.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(video, 0, 0, vw, vh, padX, padY, newW, newH);
    const { data } = ctx.getImageData(0, 0, size, size);

    const area = size * size;
    const f32 = new Float32Array(area * 3);
    for (let i = 0; i < area; i++) {
      f32[i] = data[i * 4] / 255; // R plane
      f32[area + i] = data[i * 4 + 1] / 255; // G plane
      f32[area * 2 + i] = data[i * 4 + 2] / 255; // B plane
    }

    const tensor = new this.ort!.Tensor('float32', f32, [1, 3, size, size]);
    return { tensor, scale, padX, padY };
  }

  // YOLOv8/11 output: [1, 4+numClasses, anchors]. For each anchor take the best
  // mapped class, threshold it, convert the center-form box back to full-frame
  // pixels by undoing the letterbox.
  private decode(
    output: Tensor,
    scale: number,
    padX: number,
    padY: number,
    vw: number,
    vh: number,
  ): Detection[] {
    const data = output.data as Float32Array;
    const dims = output.dims as number[]; // [1, d1, d2]
    const d1 = dims[1];
    const d2 = dims[2];
    // Ultralytics exports [1, features, anchors] with features < anchors.
    const transposed = d1 < d2;
    const numFeatures = transposed ? d1 : d2;
    const numAnchors = transposed ? d2 : d1;
    const at = (feature: number, anchor: number): number =>
      transposed ? data[feature * numAnchors + anchor] : data[anchor * numFeatures + feature];

    const detections: Detection[] = [];
    for (let a = 0; a < numAnchors; a++) {
      // Find the highest-scoring class index that we actually care about.
      let bestClass = -1;
      let bestScore = 0;
      for (let c = 4; c < numFeatures; c++) {
        const classIndex = c - 4;
        const type = this.config.classMap[classIndex];
        if (!type) {
          continue;
        }
        const score = at(c, a);
        if (score > bestScore) {
          bestScore = score;
          bestClass = classIndex;
        }
      }
      if (bestClass < 0) {
        continue;
      }
      const type = this.config.classMap[bestClass];
      if (bestScore < this.config.minScore[type]) {
        continue;
      }

      // Center-form box in letterboxed input space -> full-frame pixels.
      const cx = at(0, a);
      const cy = at(1, a);
      const bw = at(2, a);
      const bh = at(3, a);
      const x = (cx - bw / 2 - padX) / scale;
      const y = (cy - bh / 2 - padY) / scale;
      const w = bw / scale;
      const h = bh / scale;

      detections.push({
        object_type: type,
        x: clamp(x, 0, vw),
        y: clamp(y, 0, vh),
        w: Math.min(w, vw),
        h: Math.min(h, vh),
        score: bestScore,
      });
    }
    return detections;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
