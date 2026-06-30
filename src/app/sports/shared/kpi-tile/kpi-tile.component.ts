import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-kpi-tile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="kpi" [class.kpi--compact]="compact()">
      <span class="kpi__value" [class.kpi__value--compact]="compact()">{{ value() }}</span>
      <span class="kpi__label">{{ label() }}</span>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }

      .kpi {
        display: grid;
        gap: 4px;
        align-content: center;
        justify-items: center;
        padding: 22px 16px;
        border: 1px solid var(--color-border);
        border-radius: 12px;
        background: var(--color-surface);
        height: 100%;
        box-sizing: border-box;
      }

      .kpi--compact {
        gap: 2px;
        padding-block: 18px;
      }

      .kpi__value {
        font-size: 1.8rem;
        font-weight: 700;
        color: var(--color-text);
        line-height: 1;
      }

      .kpi__value--compact {
        font-size: 1rem;
        line-height: 0.95;
        text-align: center;
        max-width: 11ch;
        word-break: break-word;
        white-space: pre-line;
      }

      .kpi__label {
        font-size: 0.65rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--color-text-subtle);
        font-weight: 600;
      }
    `,
  ],
})
export class KpiTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly compact = input(false);
}
