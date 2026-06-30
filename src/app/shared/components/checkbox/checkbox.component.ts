import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

/**
 * CheckboxComponent - An accessible checkbox with label support.
 */
@Component({
  selector: 'app-checkbox',
  standalone: true,
  imports: [],
  templateUrl: './checkbox.component.html',
  styleUrl: './checkbox.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxComponent {
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly label = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);

  protected toggle(): void {
    if (this.disabled()) return;
    this.checked.set(!this.checked());
  }
}
