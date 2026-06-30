import '@tensorflow/tfjs-backend-webgl';
// CPU backend must also be registered: COCO-SSD's non-max-suppression hands a
// few ops to the CPU backend, and without it detect() throws
// "Backend name 'cpu' not found in registry".
import '@tensorflow/tfjs-backend-cpu';
import * as tf from '@tensorflow/tfjs-core';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

import { Detection } from './box-utils';
import { Detector } from './detector';

// Ask the model for many candidates and a low floor, then apply our own
// per-class thresholds. COCO-SSD's defaults (maxNumBoxes=20, minScore=0.5)
// miss most of a crowded pitch - distant players and the ball score low.
const MAX_BOXES = 60;
const DETECT_MIN_SCORE = 0.1;

const TARGET_CLASSES = new Set(['person', 'sports ball']);

// Per-class thresholds: the ball is tiny and always scores low on COCO-SSD's
// 300x300 input, so it needs a far looser floor than the players.
const MIN_CONFIDENCE: Record<Detection['object_type'], number> = {
  person: 0.3,
  'sports ball': 0.15,
};

// Tiling is used ONLY to find the ball. COCO-SSD resizes whatever you hand it to
// 300x300, so a tiny ball in a full 1080p frame is ~2px by the time the model
// sees it; detecting each tile separately makes the ball big enough to find.
// Persons come from the full-frame pass only (the model's internal NMS keeps
// them clean) - tiling persons produces partial/duplicate boxes at the seams.
const TILE_COLS = 3;
const TILE_ROWS = 2;
const TILE_OVERLAP = 0.18;

interface Tile {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

export class CocoSsdDetector implements Detector {
  private model: cocoSsd.ObjectDetection | null = null;
  private readonly tileCanvas = document.createElement('canvas');
  private tiles: readonly Tile[] = [];
  private tilesFor = '';

  async load(): Promise<void> {
    await tf.setBackend('webgl');
    await tf.ready();
    // mobilenet_v2 (the default base) is notably more accurate than
    // lite_mobilenet_v2 - worth the extra cost for a crowded pitch.
    this.model = await cocoSsd.load({ base: 'mobilenet_v2' });
  }

  dispose(): void {
    this.model?.dispose();
    this.model = null;
  }

  async detect(video: HTMLVideoElement): Promise<Detection[]> {
    if (!this.model || video.readyState < 2) {
      return [];
    }

    const persons: Detection[] = [];
    const balls: Detection[] = [];

    // Full-frame pass: persons (clean, model-deduped) AND a first shot at the ball.
    this.collect(await this.model.detect(video, MAX_BOXES, DETECT_MIN_SCORE), 0, 0, persons, balls);

    // Tiled passes: ball ONLY (persons found in tiles are discarded).
    for (const tile of this.getTiles(video.videoWidth, video.videoHeight)) {
      this.collect(await this.detectTile(video, tile), tile.sx, tile.sy, null, balls);
    }

    return [...persons, ...balls];
  }

  private async detectTile(
    video: HTMLVideoElement,
    tile: Tile,
  ): Promise<cocoSsd.DetectedObject[]> {
    const { sx, sy, sw, sh } = tile;
    this.tileCanvas.width = sw;
    this.tileCanvas.height = sh;
    const ctx = this.tileCanvas.getContext('2d');
    if (!ctx || !this.model) {
      return [];
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
    return this.model.detect(this.tileCanvas, MAX_BOXES, DETECT_MIN_SCORE);
  }

  private collect(
    predictions: readonly cocoSsd.DetectedObject[],
    offsetX: number,
    offsetY: number,
    persons: Detection[] | null,
    balls: Detection[],
  ): void {
    for (const p of predictions) {
      if (!TARGET_CLASSES.has(p.class)) {
        continue;
      }
      const type = p.class as Detection['object_type'];
      if (p.score < MIN_CONFIDENCE[type]) {
        continue;
      }
      const bucket = type === 'person' ? persons : balls;
      if (!bucket) {
        continue;
      }
      const [bx, by, bw, bh] = p.bbox;
      bucket.push({
        object_type: type,
        x: offsetX + bx,
        y: offsetY + by,
        w: bw,
        h: bh,
        score: p.score,
      });
    }
  }

  private getTiles(width: number, height: number): readonly Tile[] {
    const key = `${width}x${height}`;
    if (this.tilesFor === key && this.tiles.length) {
      return this.tiles;
    }

    const tileW = width / TILE_COLS;
    const tileH = height / TILE_ROWS;
    const padX = tileW * TILE_OVERLAP;
    const padY = tileH * TILE_OVERLAP;
    const tiles: Tile[] = [];
    for (let r = 0; r < TILE_ROWS; r++) {
      for (let c = 0; c < TILE_COLS; c++) {
        const sx = Math.max(0, Math.round(c * tileW - padX));
        const sy = Math.max(0, Math.round(r * tileH - padY));
        const ex = Math.min(width, Math.round((c + 1) * tileW + padX));
        const ey = Math.min(height, Math.round((r + 1) * tileH + padY));
        tiles.push({ sx, sy, sw: ex - sx, sh: ey - sy });
      }
    }

    this.tiles = tiles;
    this.tilesFor = key;
    return tiles;
  }
}
