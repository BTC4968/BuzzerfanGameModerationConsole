import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

/**
 * RadioButtonComponent - An accessible radio button for mutually exclusive selections.
 */
@Component({
  selector: 'app-radio-button',
  standalone: true,
  imports: [],
  templateUrl: './radio-button.component.html',
  styleUrl: './radio-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioButtonComponent {
  readonly label = input<string | null>(null);
  readonly value = input<string | null>(null);
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly name = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);

  protected onSelect(): void {
    if (this.disabled()) return;
    this.checked.set(true);
  }
}
