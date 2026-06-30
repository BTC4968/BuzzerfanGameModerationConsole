import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CheckboxComponent } from './checkbox.component';

@Component({
  selector: 'app-checkbox-styleguide',
  standalone: true,
  imports: [CheckboxComponent],
  templateUrl: './checkbox.styleguide.component.html',
  styleUrl: './checkbox.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxStyleguideComponent {
  readonly checkedA = signal(false);
  readonly checkedB = signal(true);

  interactiveCode = `<app-checkbox
  label="Option"
  [checked]="checked()"
  (checkedChange)="checked.set($event)"
/>`;
}
