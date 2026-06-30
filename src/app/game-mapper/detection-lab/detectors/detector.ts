import { Detection } from './box-utils';

// A swappable detection backend. Each implementation owns its own model loading
// and inference, but they all return the same Detection[] (full-frame pixels),
// so the page treats them interchangeably.
export interface Detector {
  /** Load weights / create the inference session. Call once before detect(). */
  load(): Promise<void>;
  /** Detect players + ball candidates in the current video frame. */
  detect(source: HTMLVideoElement): Promise<Detection[]>;
  /** Release GPU/model resources. */
  dispose(): void;
}

// One entry in the model dropdown.
export interface DetectorOption {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  /** Lazily constructs the detector when this option is selected. */
  readonly create: () => Detector;
}
