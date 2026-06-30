// Shared geometry + a single detection candidate shape used by every detector.
// Coordinates are full-frame pixels (origin top-left); score is 0..1.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  score: number;
}

export interface Detection extends Box {
  object_type: 'person' | 'sports ball';
}

/** Intersection-over-union of two boxes. */
export function iou(a: Box, b: Box): number {
  const overlap = intersection(a, b);
  if (overlap === 0) {
    return 0;
  }
  return overlap / (a.w * a.h + b.w * b.h - overlap);
}

/** Fraction of box `a` that lies inside box `b` (intersection / area of a). */
export function containment(a: Box, b: Box): number {
  const areaA = a.w * a.h;
  return areaA > 0 ? intersection(a, b) / areaA : 0;
}

function intersection(a: Box, b: Box): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  return Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
}

// Greedy non-max suppression: keep the highest-scoring box, then drop any later
// box that overlaps a kept box past iouThreshold OR sits mostly inside one
// (containment) - the latter catches nested duplicates that IoU alone misses.
export function nms<T extends Box>(
  candidates: readonly T[],
  iouThreshold: number,
  containmentThreshold = 1,
): T[] {
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  const kept: T[] = [];
  for (const candidate of sorted) {
    const duplicate = kept.some(
      (k) => iou(candidate, k) >= iouThreshold || containment(candidate, k) >= containmentThreshold,
    );
    if (!duplicate) {
      kept.push(candidate);
    }
  }
  return kept;
}
