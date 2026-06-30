import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SegmentedButtonComponent, SegmentedOption } from './segmented-button.component';

@Component({
  selector: 'app-segmented-button-styleguide',
  standalone: true,
  imports: [SegmentedButtonComponent],
  templateUrl: './segmented-button.styleguide.component.html',
  styleUrl: './segmented-button.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SegmentedButtonStyleguideComponent {
  options: SegmentedOption[] = [
    { value: 'left', label: 'Left' },
    { value: 'right', label: 'Right' },
  ];

  readonly selectedValue = signal<string>('left');

  basicCode = `<app-segmented-button 
  variant="primary"
  [options]="options"
  [(selectedValue)]="selectedValue">
</app-segmented-button>`;

  multipleCode = `<app-segmented-button 
  variant="secondary"
  [options]="options"
  [(selectedValue)]="selectedValue">
</app-segmented-button>`;

  disabledCode = `<app-segmented-button 
  variant="secondary"
  [options]="options"
  [(selectedValue)]="selectedValue"
  [disabled]="true">
</app-segmented-button>`;
}
