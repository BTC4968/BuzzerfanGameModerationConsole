import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { FeatureAccessApi } from '../../auth/feature-access-api.service';
import { FeatureAccessService } from '../../auth/feature-access.service';
import { DEFAULT_FEATURE_ACCESS } from '../../auth/feature-access';
import { AuthRole } from '../../auth/role-access';
import { FeatureKey } from '../../auth/feature-access';
import { AccessControlPage } from './access-control.page';

interface AccessControlPageTestApi {
  setRole(role: AuthRole): void;
  toggle(feature: FeatureKey, checked: boolean): void;
  save(): Promise<void>;
}

describe('AccessControlPage', () => {
  it('saves the edited map and refreshes feature access', async () => {
    const put$ = vi.fn();
    const load$ = vi.fn().mockReturnValue(of(DEFAULT_FEATURE_ACCESS));
    const api = { put$ } as unknown as FeatureAccessApi;
    const featureAccess = {
      access: signal(DEFAULT_FEATURE_ACCESS),
      load$,
    } as unknown as FeatureAccessService;

    put$.mockReturnValue(of({ access: DEFAULT_FEATURE_ACCESS, updatedAt: '2026-06-23T00:00:00.000Z' }));

    TestBed.configureTestingModule({
      providers: [
        AccessControlPage,
        { provide: FeatureAccessApi, useValue: api },
        { provide: FeatureAccessService, useValue: featureAccess },
      ],
    });

    const page = TestBed.inject(AccessControlPage) as unknown as AccessControlPageTestApi;
    page.setRole('content_moderator');
    page.toggle('publishing', true);

    await page.save();

    expect(put$).toHaveBeenCalledWith({
      ...DEFAULT_FEATURE_ACCESS,
      publishing: ['admin', 'content_moderator'],
    });
    expect(load$).toHaveBeenCalled();
  });
});
