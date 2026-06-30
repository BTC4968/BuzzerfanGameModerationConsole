import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface SegmentedOption {
  value: string;
  label: string;
}

/**
 * SegmentedButtonComponent - A button group with single selection.
 */
@Component({
  selector: 'app-segmented-button',
  standalone: true,
  imports: [],
  templateUrl: './segmented-button.component.html',
  styleUrl: './segmented-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SegmentedButtonComponent {
  readonly options = input<SegmentedOption[]>([]);
  readonly selectedValue = model<string>('');
  readonly disabled = input<boolean>(false);
  readonly variant = input<'primary' | 'secondary'>('primary');

  selectOption(value: string): void {
    if (!this.disabled()) {
      this.selectedValue.set(value);
    }
  }

  isSelected(value: string): boolean {
    const selected = this.selectedValue();
    const isFirstOption = this.options().length > 0 && value === this.options()[0].value;
    return selected === value || (!selected && isFirstOption);
  }
}
