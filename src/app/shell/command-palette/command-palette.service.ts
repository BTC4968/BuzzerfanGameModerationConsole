import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../auth/auth.service';
import { FeatureAccessService } from '../../auth/feature-access.service';
import { FeatureKey } from '../../auth/feature-access';
import { Command } from './command.model';
import { I18nService } from '../../shared/i18n/i18n.service';
import { ThemeService } from '../theme/theme.service';
import { SidebarStateService } from '../sidebar/sidebar-state.service';

interface NavSeed {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
  readonly group: string;
  readonly key: FeatureKey;
}

const NAV_SEED: readonly NavSeed[] = [
  {
    label: 'shell.sidebar.nav.sports',
    path: '/sports',
    icon: 'sports_soccer',
    group: 'shell.commandPalette.group.matchManagement',
    key: 'sports',
  },
  {
    label: 'shell.sidebar.nav.liveMatchConsole',
    path: '/live-match-console',
    icon: 'stadium',
    group: 'shell.commandPalette.group.matchManagement',
    key: 'live-match-console',
  },
  {
    label: 'gameMapper.title',
    path: '/game-mapper',
    icon: 'gps_fixed',
    group: 'shell.commandPalette.group.matchManagement',
    key: 'game-mapper',
  },
  {
    label: 'shell.sidebar.nav.organisationPanel',
    path: '/organisation',
    icon: 'corporate_fare',
    group: 'shell.commandPalette.group.matchManagement',
    key: 'organisation',
  },
  {
    label: 'shell.sidebar.nav.arenaSet',
    path: '/arena-set',
    icon: 'auto_awesome',
    group: 'shell.commandPalette.group.publishing',
    key: 'arena-set',
  },
  {
    label: 'publishing.title',
    path: '/publishing',
    icon: 'send',
    group: 'shell.commandPalette.group.publishing',
    key: 'publishing',
  },
  {
    label: 'shell.sidebar.nav.payments',
    path: '/payments',
    icon: 'payments',
    group: 'shell.commandPalette.group.finance',
    key: 'payments',
  },
  {
    label: 'systemConfig.title',
    path: '/system-config',
    icon: 'settings',
    group: 'shell.commandPalette.group.system',
    key: 'system-config',
  },
  {
    label: 'shell.sidebar.nav.configRequests',
    path: '/config-requests',
    icon: 'playlist_add_check',
    group: 'shell.commandPalette.group.system',
    key: 'config-requests',
  },
  {
    label: 'shell.sidebar.nav.designSystem',
    path: '/style-guide',
    icon: 'palette',
    group: 'shell.commandPalette.group.system',
    key: 'style-guide',
  },
];

@Injectable({ providedIn: 'root' })
export class CommandPaletteService {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly featureAccess = inject(FeatureAccessService);
  private readonly i18n = inject(I18nService);
  private readonly theme = inject(ThemeService);
  private readonly sidebar = inject(SidebarStateService);

  private readonly _isOpen = signal(false);
  readonly isOpen = this._isOpen.asReadonly();

  private readonly _query = signal('');
  readonly query = this._query.asReadonly();

  readonly commands = computed<readonly Command[]>(() => [
    ...NAV_SEED.filter((nav) => this.featureAccess.canAccess(nav.key)).map((nav) => ({
      id: `nav:${nav.path}`,
      label: nav.label,
      icon: nav.icon,
      group: `${this.i18n.translate('shell.commandPalette.group.navigateTo')} ${this.i18n.translate(nav.group)}`,
      keywords: ['go', 'open', 'jump'],
      run: () => void this.router.navigateByUrl(nav.path),
    })),
    {
      id: 'action:toggle-theme',
      label: this.theme.isDark() ? 'shell.commandPalette.action.switchToLightTheme' : 'shell.commandPalette.action.switchToDarkTheme',
      icon: this.theme.isDark() ? 'light_mode' : 'dark_mode',
      group: this.i18n.translate('shell.commandPalette.group.actions'),
      keywords: ['theme', 'dark', 'light', 'mode'],
      run: () => this.theme.toggle(),
    },
    {
      id: 'action:toggle-sidebar',
      label: this.sidebar.collapsed() ? 'shell.commandPalette.action.expandSidebar' : 'shell.commandPalette.action.collapseSidebar',
      icon: this.sidebar.collapsed() ? 'chevron_right' : 'chevron_left',
      group: this.i18n.translate('shell.commandPalette.group.actions'),
      keywords: ['sidebar', 'collapse', 'expand', 'rail'],
      run: () => this.sidebar.toggle(),
    },
  ]);

  readonly filtered = computed<readonly Command[]>(() => {
    const query = this._query().trim().toLowerCase();
    const all = this.commands();
    if (query.length === 0) return all;

    const scored: { command: Command; score: number }[] = [];
    for (const command of all) {
      const haystack = `${command.label} ${command.group} ${(command.keywords ?? []).join(' ')}`.toLowerCase();
      const score = subsequenceScore(query, haystack);
      if (score !== null) {
        scored.push({ command, score });
      }
    }
    scored.sort((a, b) => a.score - b.score);
    return scored.map(({ command }) => command);
  });

  open(): void {
    this._query.set('');
    this._isOpen.set(true);
  }

  close(): void {
    this._isOpen.set(false);
  }

  toggle(): void {
    if (this._isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  setQuery(query: string): void {
    this._query.set(query);
  }

  run(command: Command): void {
    command.run();
    this.close();
  }
}

function subsequenceScore(query: string, haystack: string): number | null {
  let queryIndex = 0;
  let score = 0;
  let lastMatch = -1;

  for (let i = 0; i < haystack.length && queryIndex < query.length; i += 1) {
    if (haystack[i] === query[queryIndex]) {
      score += lastMatch === -1 ? i : i - lastMatch;
      lastMatch = i;
      queryIndex += 1;
    }
  }

  return queryIndex === query.length ? score : null;
}
