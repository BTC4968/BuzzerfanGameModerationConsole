import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ChipComponent } from './chip.component';

@Component({
  selector: 'app-chip-styleguide',
  standalone: true,
  imports: [ChipComponent],
  templateUrl: './chip.styleguide.component.html',
  styleUrl: './chip.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipStyleguideComponent {

  defaultCode = `<app-chip>Text</app-chip>
<app-chip [disabled]="true">Text</app-chip>`;
  WithIconCode = `<app-chip icon="event_note">Text</app-chip>
<app-chip icon="event_note" [disabled]="true">Text</app-chip>`;
}