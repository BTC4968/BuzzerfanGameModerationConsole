import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * ChipComponent - A compact dismissible badge for displaying categories or filters.
 */
@Component({
  selector: 'app-chip',
  standalone: true,
  imports: [],
  templateUrl: './chip.component.html',
  styleUrl: './chip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipComponent {
  readonly icon = input<string | null>(null);
  readonly disabled = input(false);
  readonly ariaLabel = input<string | null>(null);
}