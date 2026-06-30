import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * TabComponent - A tab item within a tab group.
 */
@Component({
  selector: 'app-tab',
  standalone: true,
  imports: [],
  templateUrl: './tab.component.html',
  styleUrl: './tab.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabComponent {
  readonly label = input<string | null>(null);
  readonly icon = input<string | null>(null);
  readonly active = input(false);
  readonly disabled = input(false);
  readonly ariaLabel = input<string | null>(null);
  readonly variant = input<'primary' | 'secondary'>('primary');
}
