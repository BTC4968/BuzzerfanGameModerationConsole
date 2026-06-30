// Per-object detection record produced by the COCO-SSD pass over the match video.
//
// One *frame sample* yields MANY of these (every player + the ball it finds), so
// the detector pushes an array of records per tick into a single growing list -
// it never overwrites a "current detection" variable. That full, ordered list is
// the contract the tracking layer reads to follow objects across frames.
//
// Note on identity: this record carries NO stable object_id. COCO-SSD detects
// each frame independently and has no notion of "the same player as last frame".
// Assigning persistent ids is the tracking layer's job; it consumes these raw
// per-frame records (keyed/ordered by timestamp_ms) and stitches them into tracks.
export interface DetectionRecord {
  /** COCO class, constrained to the two we care about here. */
  readonly object_type: 'person' | 'sports ball';
  /** Bounding box, in the video's intrinsic pixel space (videoWidth x videoHeight). */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Detector confidence, 0..1, rounded to 3dp. */
  readonly confidence: number;
  /**
   * Estimated source frame index = round(currentTime * assumedFps). The video's
   * real fps is not exposed by HTMLVideoElement, so this is approximate and meant
   * for display/grouping only. Use timestamp_ms as the authoritative ordering key.
   */
  readonly frame_number: number;
  /** round(video.currentTime * 1000) at the moment of the sample. */
  readonly timestamp_ms: number;
}
