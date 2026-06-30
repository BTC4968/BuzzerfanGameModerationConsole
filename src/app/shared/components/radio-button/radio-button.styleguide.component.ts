import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RadioButtonComponent } from './radio-button.component';

@Component({
  selector: 'app-radio-button-styleguide',
  standalone: true,
  imports: [RadioButtonComponent],
  templateUrl: './radio-button.styleguide.component.html',
  styleUrl: './radio-button.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioButtonStyleguideComponent {
  readonly selectedValue = signal<string>('option2');

  readonly options = signal([
    { label: 'Default state', value: 'option1' },
    { label: 'Selected state', value: 'option2' },
    { label: 'Disabled state', value: 'option3'},
  ]);

  isSelected(value: string): boolean {
    return this.selectedValue() === value;
  }

  selectOption(value: string): void {
    this.selectedValue.set(value);
  }

  interactiveCode = `<app-radio-button
  label="Option"
  value="option1"
  [(checked)]="isSelected('option1')"
  (click)="selectOption('option1')"
/>`;
}
