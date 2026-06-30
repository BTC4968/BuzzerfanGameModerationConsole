import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * ButtonComponent - A versatile button with multiple variants and sizes.
 */
@Component({
  selector: 'app-button',
  standalone: true,
  imports: [],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  readonly variant = input<'primary' | 'secondary'>('primary');
  readonly widthMode = input<'full' | 'fixed' | 'auto'>('auto');
  readonly width = input<number | null>(null);
  readonly isRound = input(false);
  readonly size = input<'default' | 'small'>('default');
  readonly icon = input<string | null>(null);
  readonly disabled = input(false);
  readonly type = input<'button' | 'badge' | 'list'>('button');
  readonly ariaLabel = input<string | null>(null);
}
