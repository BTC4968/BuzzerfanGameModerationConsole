import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';

import { DetectionRecord } from './models/detection.model';
import { Detection, nms } from './detectors/box-utils';
import { Detector, DetectorOption } from './detectors/detector';
import { DETECTOR_OPTIONS, DEFAULT_DETECTOR_ID } from './detectors/models';

// CORS-enabled match clip on Vercel Blob. Serves video/mp4 with byte-range
// seeking and Access-Control-Allow-Origin: *, so the <video> can be read by
// WebGL without tainting the canvas (the YouTube-embed problem we just left).
const VIDEO_SRC =
  'https://iqbxyevqgpz0al4x.public.blob.vercel-storage.com/media/match-3min.mp4';

// Sample a few times a second rather than every frame - detection is the
// bottleneck and ~3/s is plenty for tracking a soccer game.
const SAMPLE_INTERVAL_MS = 50;

// Player-merge safety net applied on top of whatever the detector returns.
const PERSON_IOU = 0.5;
const CONTAINMENT = 0.7;

// HTMLVideoElement does not expose true fps; assume 30 to derive a frame index
// for display. timestamp_ms remains the authoritative key (see DetectionRecord).
const ASSUMED_FPS = 30;

const BOX_COLORS: Record<DetectionRecord['object_type'], string> = {
  person: '#22d3ee',
  'sports ball': '#f59e0b',
};

type LabStatus = 'loading-model' | 'ready' | 'sampling' | 'error';

@Component({
  selector: 'app-detection-lab',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './detection-lab.page.html',
  styleUrl: './detection-lab.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetectionLabPage implements AfterViewInit, OnDestroy {
  private readonly videoRef = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly videoSrc = VIDEO_SRC;

  // Model picker.
  protected readonly modelOptions = DETECTOR_OPTIONS;
  protected readonly selectedModelId = signal(DEFAULT_DETECTOR_ID);
  protected readonly selectedModel = signal<DetectorOption>(
    DETECTOR_OPTIONS.find((o) => o.id === DEFAULT_DETECTOR_ID) ?? DETECTOR_OPTIONS[0],
  );

  protected readonly status = signal<LabStatus>('loading-model');
  protected readonly errorMessage = signal<string | null>(null);

  // Live counters for the panel.
  protected readonly frameSampleCount = signal(0);
  protected readonly totalDetections = signal(0);
  protected readonly lastInferenceMs = signal(0);
  // Snapshot of the most recent frame's records, for the on-screen table.
  protected readonly currentFrame = signal<readonly DetectionRecord[]>([]);

  // THE growing list. Every sample tick pushes its records here; nothing ever
  // replaces it. This is exactly what the tracking layer consumes.
  private readonly detections: DetectionRecord[] = [];

  private detector: Detector | null = null;
  // Bumped on every model switch so a slow load that resolves late can tell it
  // has been superseded and bail out instead of clobbering the newer detector.
  private loadToken = 0;
  private sampling = false;
  private loopActive = false;

  async ngAfterViewInit(): Promise<void> {
    const video = this.videoRef().nativeElement;
    video.addEventListener('loadedmetadata', () => this.syncCanvasSize());
    video.addEventListener('play', () => this.startSampling());
    video.addEventListener('pause', () => this.stopSampling());
    video.addEventListener('ended', () => this.stopSampling());

    await this.loadModel(this.selectedModelId());
  }

  ngOnDestroy(): void {
    this.sampling = false;
    this.detector?.dispose();
    this.detector = null;
  }

  /** Switch the active detector (from the dropdown). */
  protected async onModelChange(id: string): Promise<void> {
    if (id === this.selectedModelId() && this.status() !== 'error') {
      return;
    }
    // Switching mid-play is confusing; pause and let the user restart.
    this.videoRef().nativeElement.pause();
    this.selectedModelId.set(id);
    await this.loadModel(id);
  }

  private async loadModel(id: string): Promise<void> {
    const option = this.modelOptions.find((o) => o.id === id);
    if (!option) {
      return;
    }
    this.selectedModel.set(option);

    const token = ++this.loadToken;
    this.sampling = false;
    this.status.set('loading-model');
    this.errorMessage.set(null);

    this.detector?.dispose();
    this.detector = null;

    try {
      const detector = option.create();
      await detector.load();
      // A newer switch happened while we were loading - discard this one.
      if (token !== this.loadToken) {
        detector.dispose();
        return;
      }
      this.detector = detector;
      this.status.set('ready');
    } catch (error) {
      if (token === this.loadToken) {
        this.fail(`Failed to load ${option.label}.`, error);
      }
    }
  }

  /** Clear the accumulated list and overlay - lets you re-run a clean pass. */
  protected resetDetections(): void {
    this.detections.length = 0;
    this.totalDetections.set(0);
    this.frameSampleCount.set(0);
    this.currentFrame.set([]);
    this.clearOverlay();
  }

  /** Download the full accumulated array as JSON for inspection / handoff. */
  protected downloadDetections(): void {
    const blob = new Blob([JSON.stringify(this.detections, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `detections-${this.detections.length}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private startSampling(): void {
    if (!this.detector || this.sampling) {
      return;
    }
    this.sampling = true;
    this.status.set('sampling');
    void this.runDetectionLoop();
  }

  private stopSampling(): void {
    this.sampling = false;
    if (this.status() === 'sampling') {
      this.status.set('ready');
    }
  }

  // Self-pacing loop: detect, then wait out the remainder of the interval. We
  // await each detect() before scheduling the next so inferences never overlap
  // (a single detect can exceed the interval on a slow machine).
  private async runDetectionLoop(): Promise<void> {
    if (this.loopActive) {
      return;
    }
    this.loopActive = true;

    const video = this.videoRef().nativeElement;
    while (this.sampling && this.detector && !video.paused && !video.ended) {
      const started = performance.now();
      try {
        await this.detectCurrentFrame();
      } catch (error) {
        this.fail('Detection failed on a frame.', error);
        break;
      }
      const elapsed = performance.now() - started;
      this.lastInferenceMs.set(Math.round(elapsed));
      await delay(Math.max(0, SAMPLE_INTERVAL_MS - elapsed));
    }

    this.loopActive = false;
  }

  private async detectCurrentFrame(): Promise<void> {
    const video = this.videoRef().nativeElement;
    if (!this.detector || video.readyState < 2) {
      return;
    }

    const raw = await this.detector.detect(video);

    // Players: dedupe with a containment-aware NMS safety net.
    // Ball: exactly one in a match, so keep only the single best candidate.
    const merged = nms(
      raw.filter((d) => d.object_type === 'person'),
      PERSON_IOU,
      CONTAINMENT,
    );
    const bestBall = raw
      .filter((d) => d.object_type === 'sports ball')
      .reduce<Detection | null>((best, b) => (best && best.score >= b.score ? best : b), null);
    if (bestBall) {
      merged.push(bestBall);
    }

    const timestampMs = Math.round(video.currentTime * 1000);
    const frameNumber = Math.round(video.currentTime * ASSUMED_FPS);
    const frameRecords: DetectionRecord[] = merged.map((c) => ({
      object_type: c.object_type,
      x: Math.round(c.x),
      y: Math.round(c.y),
      w: Math.round(c.w),
      h: Math.round(c.h),
      confidence: Math.round(c.score * 1000) / 1000,
      frame_number: frameNumber,
      timestamp_ms: timestampMs,
    }));

    // Push, never overwrite: one frame contributes many records to the list.
    this.detections.push(...frameRecords);

    this.totalDetections.set(this.detections.length);
    this.frameSampleCount.update((n) => n + 1);
    this.currentFrame.set(frameRecords);
    this.drawOverlay(frameRecords);
  }

  private syncCanvasSize(): void {
    const video = this.videoRef().nativeElement;
    const canvas = this.canvasRef().nativeElement;
    // Match the video's intrinsic resolution so bbox pixels map 1:1; CSS stretches
    // the canvas over the displayed video, so boxes scale with it automatically.
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  private drawOverlay(records: readonly DetectionRecord[]): void {
    const canvas = this.canvasRef().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2;
    ctx.font = '14px sans-serif';
    ctx.textBaseline = 'bottom';

    for (const r of records) {
      const color = BOX_COLORS[r.object_type];
      ctx.strokeStyle = color;
      ctx.strokeRect(r.x, r.y, r.w, r.h);

      const label = `${r.object_type} ${(r.confidence * 100).toFixed(0)}%`;
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = color;
      ctx.fillRect(r.x, r.y - 18, textWidth + 8, 18);
      ctx.fillStyle = '#0b1120';
      ctx.fillText(label, r.x + 4, r.y - 2);
    }
  }

  private clearOverlay(): void {
    const canvas = this.canvasRef().nativeElement;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  }

  private fail(message: string, error: unknown): void {
    this.sampling = false;
    this.status.set('error');
    this.errorMessage.set(message);
    // Surface the underlying cause for debugging without crashing the page.
    console.error('[detection-lab]', message, error);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
