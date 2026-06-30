import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * NavBarIconComponent - An icon button for navigation bars or toolbars.
 */
@Component({
  selector: 'app-nav-bar-icon',
  standalone: true,
  imports: [],
  templateUrl: './nav-bar-icon.component.html',
  styleUrl: './nav-bar-icon.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavBarIconComponent {
  readonly icon = input.required<string>();
  readonly label = input<string | null>(null);
  readonly active = input(false);
  readonly disabled = input(false);
  readonly ariaLabel = input<string | null>(null);
}
