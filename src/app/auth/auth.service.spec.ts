import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../system-config/config/api.config';
import { AuthService } from './auth.service';

const LOGIN_URL = `${SYSTEM_CONFIG_API_BASE_URL}/api/auth/login`;
const REGISTER_URL = `${SYSTEM_CONFIG_API_BASE_URL}/api/auth/register`;

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthService],
    });

    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('signs in with seeded credentials', async () => {
    const promise = firstValueFrom(auth.signIn$('admin@buzzer.dev', 'admin123'));

    const req = http.expectOne(LOGIN_URL);
    expect(req.request.method).toBe('POST');
    req.flush({
      user: {
        id: 'user-admin',
        email: 'admin@buzzer.dev',
        name: 'Admin User',
        role: 'admin',
      },
      token: 'fake-jwt',
    });

    const user = await promise;

    expect(user.email).toBe('admin@buzzer.dev');
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.isAdmin()).toBe(true);
    expect(auth.currentUser()?.displayName).toBe('Admin User');
    expect(auth.getToken()).toBe('fake-jwt');
  });

  it('registers a user without starting a session', async () => {
    const promise = firstValueFrom(
      auth.register$('Jordan Carter', 'jordan@buzzer.dev', 'supersecret'),
    );

    const req = http.expectOne(REGISTER_URL);
    expect(req.request.method).toBe('POST');
    req.flush({
      user: {
        id: 'user-new',
        email: 'jordan@buzzer.dev',
        name: 'Jordan Carter',
        role: 'organisation',
      },
      token: 'new-fake-jwt',
    });

    const user = await promise;

    expect(user.email).toBe('jordan@buzzer.dev');
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.currentUser()).toBeNull();
    expect(auth.getToken()).toBeNull();
  });

  it('accepts regular user accounts without throwing', async () => {
    const promise = firstValueFrom(
      auth.register$('Visitor One', 'visitor@buzzer.dev', 'supersecret'),
    );

    const req = http.expectOne(REGISTER_URL);
    req.flush({
      user: {
        id: 'user-visitor',
        email: 'visitor@buzzer.dev',
        name: 'Visitor One',
        role: 'regular user',
      },
      token: 'visitor-jwt',
    });

    const user = await promise;

    expect(user.role).toBe('regular user');
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('rejects invalid credentials', async () => {
    const promise = firstValueFrom(auth.signIn$('admin@buzzer.dev', 'wrong-password'));

    const req = http.expectOne(LOGIN_URL);
    req.flush(
      { error: { message: 'Invalid email or password.' } },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expect(promise).rejects.toThrow(/Invalid email or password\./);
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('clears the local session on sign out', async () => {
    const promise = firstValueFrom(auth.signIn$('moderator@buzzer.dev', 'moderator123'));
    http.expectOne(LOGIN_URL).flush({
      user: {
        id: 'user-editor',
        email: 'moderator@buzzer.dev',
        name: 'Console Editor',
        role: 'content_moderator',
      },
      token: 'fake-jwt',
    });
    await promise;

    auth.signOut();

    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.currentUser()).toBeNull();
    expect(auth.getToken()).toBeNull();
  });
});
