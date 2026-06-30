import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DropdownComponent, DropdownOption } from './dropdown.component';

@Component({
  selector: 'app-dropdown-styleguide',
  standalone: true,
  imports: [DropdownComponent],
  templateUrl: './dropdown.styleguide.component.html',
  styleUrl: './dropdown.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownStyleguideComponent {
  options: DropdownOption[] = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
    { value: 'option4', label: 'Option 4' },
    { value: 'option5', label: 'Option 5' },
  ];

  readonly selectedValue = signal<string>('');

  basicBigCode = `<app-dropdown 
  [options]="options"
  [(selectedValue)]="selectedValue"
  size="big"
  placeholder="Select an option">
</app-dropdown>`;

  basicSmallCode = `<app-dropdown 
  [options]="options"
  [(selectedValue)]="selectedValue"
  size="small"
  placeholder="Select an option">
</app-dropdown>`;

  disabledBigCode = `<app-dropdown 
  [options]="options"
  [(selectedValue)]="selectedValue"
  size="big"
  [disabled]="true"
  placeholder="Select an option">
</app-dropdown>`;

  disabledSmallCode = `<app-dropdown 
  [options]="options"
  [(selectedValue)]="selectedValue"
  size="small"
  [disabled]="true"
  placeholder="Select an option">
</app-dropdown>`;
}
