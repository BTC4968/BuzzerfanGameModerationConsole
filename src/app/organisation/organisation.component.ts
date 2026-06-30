import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { OrganisationApi } from './services/organisation-api.service';
import { TranslatePipe } from '../shared/i18n/translate.pipe';

interface OrgNavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
}

interface OrgNavGroup {
  readonly label: string;
  readonly items: readonly OrgNavItem[];
}

@Component({
  selector: 'app-organisation-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  templateUrl: './organisation.component.html',
  styleUrl: './organisation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganisationComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly orgApi = inject(OrganisationApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly currentUser = this.auth.currentUser;
  protected readonly currentUserInitial = this.auth.currentUserInitial;
  protected readonly isAdmin = this.auth.isAdmin;

  // Fetch from live backend; will fall back to default if call fails
  readonly organisation = toSignal(this.orgApi.getOrganisation$());

  // Desktop: shrink the sidebar to an icon rail. Mobile: slide it in as a drawer.
  protected readonly collapsed = signal(false);
  protected readonly mobileOpen = signal(false);

  // Labels are i18n keys, translated in the template via the translate pipe.
  protected readonly groups: readonly OrgNavGroup[] = [
    {
      label: 'org.nav.main',
      items: [
        { label: 'org.nav.dashboard', path: '/organisation/dashboard', icon: 'dashboard' },
        { label: 'org.nav.squad', path: '/organisation/squad', icon: 'group' },
        { label: 'org.nav.staff', path: '/organisation/staff', icon: 'supervisor_account' },
        { label: 'org.nav.arenas', path: '/organisation/arenas', icon: 'stadium' },
        { label: 'org.nav.tryouts', path: '/organisation/tryouts', icon: 'calendar_today' },
      ],
    },
    {
      label: 'org.nav.settings',
      items: [
        { label: 'org.nav.planBilling', path: '/organisation/plan-billing', icon: 'credit_card' },
        { label: 'org.nav.settings', path: '/organisation/settings', icon: 'settings' },
      ],
    },
  ];

  constructor() {
    // Close the mobile drawer whenever a navigation completes, so tapping a link
    // dismisses it like the main shell sidebar does.
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.mobileOpen.set(false));
  }

  protected toggleCollapse(): void {
    this.collapsed.update((c) => !c);
  }

  protected toggleMobile(): void {
    this.mobileOpen.update((open) => !open);
  }

  protected closeMobile(): void {
    this.mobileOpen.set(false);
  }

  protected signOut(): void {
    this.orgApi.clearCache();
    this.auth.signOut();
    void this.router.navigateByUrl('/login');
  }
}
