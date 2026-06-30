import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SwitchComponent } from './switch.component';

@Component({
  selector: 'app-switch-styleguide',
  standalone: true,
  imports: [SwitchComponent],
  templateUrl: './switch.styleguide.component.html',
  styleUrl: './switch.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchStyleguideComponent {
  
  readonly onState = signal(false);
  readonly offState = signal(true);

  interactiveCode = `<app-switch
  label="Enable feature"
  [checked]="enabled()"
  (checkedChange)="enabled.set($event)"
/>`;
}
