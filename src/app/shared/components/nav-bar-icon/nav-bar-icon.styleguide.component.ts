import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NavBarIconComponent } from './nav-bar-icon.component';

@Component({
  selector: 'app-nav-bar-icon-styleguide',
  standalone: true,
  imports: [NavBarIconComponent],
  templateUrl: './nav-bar-icon.styleguide.component.html',
  styleUrl: './nav-bar-icon.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavBarIconStyleguideComponent {
  readonly activeIcon = signal<string | null>(null);

  setActive(icon: string): void {
    this.activeIcon.set(this.activeIcon() === icon ? null : icon);
  }

  iconOnlyCode = `<app-nav-bar-icon icon="settings" />`;

  iconWithLabelCode = `<app-nav-bar-icon icon="settings" label="Settings" />`;

}
