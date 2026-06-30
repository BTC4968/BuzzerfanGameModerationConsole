import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';

import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

export interface ConfirmDialogData {
  readonly title: string;
  readonly body: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly danger?: boolean;
  readonly swapButtons?: boolean;
  readonly confirmGhost?: boolean;
  readonly cancelPrimary?: boolean;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  readonly data = input.required<ConfirmDialogData>();
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelled.emit();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.cancelled.emit();
  }
}
