import { ChangeDetectionStrategy, Component, input, model, signal, effect } from '@angular/core';

/**
 * InputComponent - A controlled text input with validation states.
 */
@Component({
  selector: 'app-input',
  standalone: true,
  imports: [],
  templateUrl: './input.component.html',
  styleUrl: './input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputComponent {
  readonly value = model<string>('');
  readonly placeholder = input<string>('');
  readonly helperText = input<string | null>(null);
  readonly state = input<'default' | 'error' | 'success'>('default');
  readonly disabled = input<boolean>(false);
  readonly ariaLabel = input<string | null>(null);
  readonly doneClear = signal<boolean>(false);
  readonly iconMap: Record<'default' | 'success' | 'error', string> = {
    default: 'close',
    success: 'check',
    error: 'close',
  };

  constructor() {
    effect(() => {
      if (this.value()) { 
        this.doneClear.set(false);
      }
    });
  }

  onClear(): void {
    if (this.state() === 'success') {
      this.doneClear.set(true);
    } else {
      this.value.set('');
    }
  }
}
