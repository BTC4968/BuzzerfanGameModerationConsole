import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { CommandPaletteComponent } from '../command-palette/command-palette.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { SidebarStateService } from '../sidebar/sidebar-state.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [SidebarComponent, RouterOutlet, CommandPaletteComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sidebarOpen = signal(false);
  protected readonly sidebarState = inject(SidebarStateService);
  protected readonly isSports = signal(this.router.url.startsWith('/sports'));
  protected readonly isOrganisation = signal(this.router.url.startsWith('/organisation'));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.sidebarOpen.set(false);
        this.isSports.set(event.urlAfterRedirects.startsWith('/sports'));
        this.isOrganisation.set(event.urlAfterRedirects.startsWith('/organisation'));
      });
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
