import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../system-config/config/api.config';
import { AuthService } from './auth.service';
import { FeatureAccessService } from './feature-access.service';
import { AuthRole } from './role-access';

const URL = `${SYSTEM_CONFIG_API_BASE_URL}/api/feature-access`;

function signedInAs(auth: AuthService, role: AuthRole): void {
  auth.currentUser.set({ id: `user-${role}`, email: `${role}@buzzer.dev`, displayName: role, role });
}

describe('FeatureAccessService', () => {
  let service: FeatureAccessService;
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthService, FeatureAccessService],
    });

    auth = TestBed.inject(AuthService);
    service = TestBed.inject(FeatureAccessService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('starts at the baked-in defaults', () => {
    expect(service.access().publishing).toEqual(['admin']);
    expect(service.access().organisation).toEqual(['admin', 'organisation']);
  });

  it('merges the server map over defaults and canAccess reflects it per role', async () => {
    signedInAs(auth, 'content_moderator');
    const promise = firstValueFrom(service.load$());

    http.expectOne(URL).flush({
      access: { publishing: ['admin', 'content_moderator'] },
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await promise;

    // Overridden key applied; untouched key keeps its default.
    expect(service.access().publishing).toEqual(['admin', 'content_moderator']);
    expect(service.access().payments).toEqual(['admin']);

    // content_moderator now reaches publishing but still not payments.
    expect(service.canAccess('publishing')).toBe(true);
    expect(service.canAccess('payments')).toBe(false);
  });

  it('denies everything when signed out', () => {
    auth.currentUser.set(null);
    expect(service.canAccess('publishing')).toBe(false);
    expect(service.canAccess('organisation')).toBe(false);
  });

  it('keeps the defaults when the API errors', async () => {
    signedInAs(auth, 'admin');
    const promise = firstValueFrom(service.load$());

    http.expectOne(URL).flush('boom', { status: 500, statusText: 'Server Error' });
    await promise;

    expect(service.access().publishing).toEqual(['admin']);
    expect(service.canAccess('publishing')).toBe(true);
  });

  it('routes a regular user to the first allowed feature', () => {
    signedInAs(auth, 'regular user');
    service.access.set({
      ...service.access(),
      publishing: ['admin', 'regular user'],
    });

    expect(service.getLandingPath()).toBe('/publishing');
  });

  it('resets the cached feature map on sign out', async () => {
    signedInAs(auth, 'admin');
    const promise = firstValueFrom(service.load$());

    http.expectOne(URL).flush({
      access: { organisation: ['admin'] },
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await promise;

    auth.signOut();

    expect(service.access().organisation).toEqual(['admin', 'organisation']);
  });

  it('reloads the feature map after a different user signs in', async () => {
    signedInAs(auth, 'admin');
    const firstLoad = firstValueFrom(service.loadIfNeeded$());

    http.expectOne(URL).flush({
      access: { publishing: ['admin'] },
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await firstLoad;

    auth.signOut();
    signedInAs(auth, 'content_moderator');

    const secondLoad = firstValueFrom(service.loadIfNeeded$());
    http.expectOne(URL).flush({
      access: { publishing: ['admin', 'content_moderator'] },
      updatedAt: '2026-06-23T00:00:01.000Z',
    });
    await secondLoad;

    expect(service.canAccess('publishing')).toBe(true);
  });
});
