import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../auth/auth.service';
import { FeatureAccessService } from '../../auth/feature-access.service';
import { FeatureKey } from '../../auth/feature-access';
import { AuthRole } from '../../auth/role-access';
import { CommandPaletteService } from '../command-palette/command-palette.service';
import { ThemeService } from '../theme/theme.service';
import { SidebarStateService } from './sidebar-state.service';
import { I18nService } from '../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';

interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
  readonly key?: FeatureKey;
  readonly roles?: readonly AuthRole[];
}

interface NavGroup {
  readonly label: string;
  readonly items: readonly NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  private readonly featureAccess = inject(FeatureAccessService);
  private readonly router = inject(Router);
  protected readonly theme = inject(ThemeService);
  protected readonly state = inject(SidebarStateService);
  protected readonly palette = inject(CommandPaletteService);
  protected readonly i18n = inject(I18nService);
  protected readonly currentUser = this.auth.currentUser;
  protected readonly currentUserInitial = this.auth.currentUserInitial;

  protected readonly isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform);

  protected readonly groups: readonly NavGroup[] = [
    {
      label: 'shell.sidebar.group.matchManagement',
      items: [
        { label: 'shell.sidebar.nav.sports', path: '/sports', icon: 'sports_soccer', key: 'sports' },
        { label: 'shell.sidebar.nav.liveMatchConsole', path: '/live-match-console', icon: 'sports_score', key: 'live-match-console' },
        { label: 'gameMapper.title', path: '/game-mapper', icon: 'sports_soccer', key: 'game-mapper' },
        { label: 'shell.sidebar.nav.organisationPanel', path: '/organisation', icon: 'corporate_fare', key: 'organisation' },
        { label: 'tournament.title', path: '/tournaments', icon: 'emoji_events', key: 'tournaments' },
      ],
    },
    {
      label: 'shell.sidebar.group.publishing',
      items: [
        { label: 'shell.sidebar.nav.arenaSet', path: '/arena-set', icon: 'auto_awesome', key: 'arena-set' },
        { label: 'publishing.title', path: '/publishing', icon: 'campaign', key: 'publishing' },
      ],
    },
    {
      label: 'shell.sidebar.group.finance',
      items: [{ label: 'shell.sidebar.nav.payments', path: '/payments', icon: 'payments', key: 'payments' }],
    },
    {
      label: 'shell.sidebar.group.system',
      items: [
        { label: 'systemConfig.title', path: '/system-config', icon: 'settings', key: 'system-config' },
        { label: 'shell.sidebar.nav.configRequests', path: '/config-requests', icon: 'playlist_add_check', key: 'config-requests' },
        { label: 'shell.sidebar.nav.designSystem', path: '/style-guide', icon: 'palette', key: 'style-guide' },
        { label: 'shell.sidebar.nav.accessControl', path: '/access-control', icon: 'admin_panel_settings', roles: ['admin'] },
        { label: 'shell.sidebar.nav.chartCatalogue', path: '/chart-catalogue', icon: 'palette', roles: ['admin'] },
      ],
    },
  ];

  protected readonly visibleGroups = computed(() =>
    this.groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => this.canShowItem(item)),
      }))
      .filter((group) => group.items.length > 0),
  );

  private canShowItem(item: NavItem): boolean {
    const roleAllowed = item.roles ? this.auth.canAccessRoles(item.roles) : false;
    const featureAllowed = item.key ? this.featureAccess.canAccess(item.key) : false;

    if (item.roles && item.key) {
      return roleAllowed || featureAllowed;
    }

    if (item.roles) {
      return roleAllowed;
    }

    if (item.key) {
      return featureAllowed;
    }

    return true;
  }

  protected toggleTheme(): void {
    this.theme.toggle();
  }

  protected toggleCollapse(): void {
    this.state.toggle();
  }

  protected openPalette(): void {
    this.palette.open();
  }

  protected signOut(): void {
    this.auth.signOut();
    void this.router.navigateByUrl('/login');
  }

  protected readonly langMenuOpen = signal(false);

  protected toggleLangMenu(): void {
    this.langMenuOpen.update((open) => !open);
  }

  protected closeLangMenu(): void {
    this.langMenuOpen.set(false);
  }

  protected selectLanguage(lang: string): void {
    void this.i18n.setLanguage(lang);
    this.langMenuOpen.set(false);
  }
}
