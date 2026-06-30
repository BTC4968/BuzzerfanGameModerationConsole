import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastKind, ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-host" aria-live="polite" aria-atomic="false">
      @for (toast of toasts(); track toast.id) {
        <div class="toast toast--{{ toast.kind }}" role="status">
          <span class="toast__icon material-symbols-outlined" aria-hidden="true">{{ icon(toast.kind) }}</span>
          <span class="toast__message">{{ toast.message }}</span>
          <button
            type="button"
            class="toast__close"
            (click)="dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            <span class="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-host {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 2000;
        display: grid;
        gap: 10px;
        width: min(360px, calc(100vw - 40px));
        pointer-events: none;
      }

      .toast {
        pointer-events: auto;
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 10px;
        padding: 12px 14px;
        border: 1px solid var(--color-border);
        border-left-width: 3px;
        border-radius: 10px;
        background: var(--color-surface);
        color: var(--color-text);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        font-size: 0.85rem;
      }

      .toast--success {
        border-left-color: var(--color-success);
      }

      .toast--success .toast__icon {
        color: var(--color-success);
      }

      .toast--error {
        border-left-color: #d9374a;
      }

      .toast--error .toast__icon {
        color: #d9374a;
      }

      .toast--info {
        border-left-color: var(--color-accent);
      }

      .toast--info .toast__icon {
        color: var(--color-accent);
      }

      .toast__icon {
        font-size: 20px;
      }

      .toast__message {
        line-height: 1.4;
      }

      .toast__close {
        appearance: none;
        border: none;
        background: transparent;
        color: var(--color-text-muted);
        cursor: pointer;
        display: inline-flex;
        padding: 2px;
      }

      .toast__close:hover {
        color: var(--color-text);
      }

      .toast__close .material-symbols-outlined {
        font-size: 18px;
      }
    `,
  ],
})
export class ToastContainerComponent {
  private readonly service = inject(ToastService);
  protected readonly toasts = this.service.toasts;

  protected icon(kind: ToastKind): string {
    switch (kind) {
      case 'success':
        return 'check_circle';
      case 'error':
        return 'error';
      case 'info':
        return 'info';
    }
  }

  protected dismiss(id: number): void {
    this.service.dismiss(id);
  }
}
