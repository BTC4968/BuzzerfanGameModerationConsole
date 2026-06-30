import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AuthService } from '../../auth/auth.service';
import { FeatureAccessService } from '../../auth/feature-access.service';
import { AuthRole } from '../../auth/role-access';
import { FeatureKey } from '../../auth/feature-access';
import { CommandPaletteService } from '../command-palette/command-palette.service';
import { SidebarStateService } from './sidebar-state.service';
import { ThemeService } from '../theme/theme.service';
import { I18nService } from '../../shared/i18n/i18n.service';
import { SidebarComponent } from './sidebar.component';

interface SidebarComponentTestApi {
  groups: readonly {
    label: string;
    items: readonly {
      label: string;
      path: string;
      icon: string;
      key?: FeatureKey;
      roles?: readonly AuthRole[];
    }[];
  }[];
  visibleGroups(): readonly {
    label: string;
    items: readonly {
      label: string;
      path: string;
      icon: string;
      key?: FeatureKey;
      roles?: readonly AuthRole[];
    }[];
  }[];
}

describe('SidebarComponent', () => {
  it('allows an item with both gates when either gate grants access', () => {
    const auth = {
      currentUser: signal(null),
      currentUserInitial: signal('A'),
      canAccessRoles: vi.fn().mockReturnValue(true),
      signOut: vi.fn(),
      getLandingPath: vi.fn(),
    } as unknown as AuthService;

    const featureAccess = {
      canAccess: vi.fn().mockReturnValue(false),
    } as unknown as FeatureAccessService;

    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: FeatureAccessService, useValue: featureAccess },
        { provide: CommandPaletteService, useValue: {} },
        { provide: SidebarStateService, useValue: { collapsed: signal(false), toggle: vi.fn() } },
        { provide: ThemeService, useValue: { isDark: signal(false), toggle: vi.fn() } },
        { provide: I18nService, useValue: { currentLang: signal('en'), supportedLangs: signal(['en']), setLanguage: vi.fn(), languageName: vi.fn((lang: string) => lang) } },
      ],
    });

    const fixture = TestBed.createComponent(SidebarComponent);
    const component = fixture.componentInstance as unknown as SidebarComponentTestApi;

    component.groups = [
      {
        label: 'test',
        items: [
          {
            label: 'test item',
            path: '/test',
            icon: 'lock',
            key: 'publishing',
            roles: ['admin'],
          },
        ],
      },
    ];

    expect(component.visibleGroups()).toEqual([
      {
        label: 'test',
        items: [
          {
            label: 'test item',
            path: '/test',
            icon: 'lock',
            key: 'publishing',
            roles: ['admin'],
          },
        ],
      },
    ]);
  });
});
