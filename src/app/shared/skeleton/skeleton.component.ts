import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// A single shimmering placeholder bar. Compose several to build skeleton rows
// while data loads. Width/height are CSS lengths so callers can match the real
// content's footprint.
@Component({
  selector: 'app-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="skeleton" [style.width]="width()" [style.height]="height()" aria-hidden="true"></span>`,
  styles: [
    `
      .skeleton {
        display: block;
        border-radius: 6px;
        background: linear-gradient(
          90deg,
          var(--color-hover) 25%,
          var(--color-border) 50%,
          var(--color-hover) 75%
        );
        background-size: 400% 100%;
        animation: skeleton-shimmer 1.4s ease infinite;
      }

      @keyframes skeleton-shimmer {
        0% {
          background-position: 100% 50%;
        }
        100% {
          background-position: 0 50%;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .skeleton {
          animation: none;
        }
      }
    `,
  ],
})
export class SkeletonComponent {
  readonly width = input<string>('100%');
  readonly height = input<string>('14px');
}
