import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { SportsIconComponent } from '../sports-icon/sports-icon.component';

@Component({
  selector: 'app-section-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SportsIconComponent],
  template: `
    <header class="section-header">
      <h3 class="section-header__title">{{ title() }}</h3>
      <div class="section-header__right">
        @if (onboardedCount() !== null && totalCount() !== null) {
          <span class="section-header__progress">
            {{ onboardedCount() }} / {{ totalCount() }} Onboarded
          </span>
        }
        @if (bulkLabel()) {
          <button
            type="button"
            class="section-header__action section-header__action--ghost"
            (click)="bulk.emit()"
          >
            <app-sports-icon name="upload_file" />
            {{ bulkLabel() }}
          </button>
        }
        @if (actionLabel()) {
          <button type="button" class="section-header__action" (click)="action.emit()">
            <app-sports-icon name="add" />
            {{ actionLabel() }}
          </button>
        }
      </div>
    </header>
  `,
  styles: [
    `
      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin: 6px 0 8px;
        flex-wrap: wrap;
      }

      .section-header__title {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
        color: var(--color-text);
      }

      .section-header__right {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .section-header__progress {
        font-size: 0.75rem;
        color: var(--color-text-muted);
      }

      .section-header__action {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 12px;
        border: 1px solid var(--color-border);
        border-radius: 8px;
        background: var(--color-surface);
        color: var(--color-text);
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 120ms ease;

        &:hover {
          background: var(--color-hover);
        }

        &--ghost {
          background: transparent;
          color: var(--color-text-muted);

          &:hover {
            background: var(--color-hover);
            color: var(--color-text);
          }
        }
        app-sports-icon {
          font-size: 16px;
        }
      }
    `,
  ],
})
export class SectionHeaderComponent {
  readonly title = input.required<string>();
  readonly actionLabel = input<string | null>(null);
  readonly bulkLabel = input<string | null>(null);
  readonly onboardedCount = input<number | null>(null);
  readonly totalCount = input<number | null>(null);

  readonly action = output<void>();
  readonly bulk = output<void>();
}
