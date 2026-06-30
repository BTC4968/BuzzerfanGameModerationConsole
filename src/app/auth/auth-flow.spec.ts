import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SYSTEM_CONFIG_API_BASE_URL } from '../system-config/config/api.config';
import { DEFAULT_FEATURE_ACCESS } from './feature-access';
import { guestGuard, roleGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { CreateAccountPage } from './create-account/create-account.page';
import { LoginPage } from './login/login.page';

@Component({
  standalone: true,
  template: '<p>Publishing area</p>',
})
class PublishingStubComponent {}

@Component({
  standalone: true,
  template: '<p>Arena Set area</p>',
})
class ArenaSetStubComponent {}

@Component({
  standalone: true,
  template: '<p>Organisation area</p>',
})
class OrganisationStubComponent {}

@Component({
  standalone: true,
  template: '<p>This account cannot use the console</p>',
})
class NoAccessStubComponent {}

const LOGIN_URL = `${SYSTEM_CONFIG_API_BASE_URL}/api/auth/login`;
const REGISTER_URL = `${SYSTEM_CONFIG_API_BASE_URL}/api/auth/register`;
const FEATURE_ACCESS_URL = `${SYSTEM_CONFIG_API_BASE_URL}/api/feature-access`;

async function settleHarness(harness: RouterTestingHarness): Promise<void> {
  await harness.fixture.whenStable();
  harness.detectChanges();
}

describe('Authentication flow', () => {
  let harness: RouterTestingHarness;
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'login',
            pathMatch: 'full',
            canActivate: [guestGuard],
            component: LoginPage,
          },
          {
            path: 'create-account',
            canActivate: [guestGuard],
            component: CreateAccountPage,
          },
          {
            path: 'publishing',
            canActivate: [roleGuard(['admin'])],
            component: PublishingStubComponent,
          },
          {
            path: 'arena-set',
            canActivate: [roleGuard(['admin', 'content_moderator'])],
            component: ArenaSetStubComponent,
          },
          {
            path: 'organisation',
            canActivate: [roleGuard(['admin', 'organisation'])],
            component: OrganisationStubComponent,
          },
          {
            path: 'no-access',
            component: NoAccessStubComponent,
          },
          {
            path: '',
            pathMatch: 'full',
            component: PublishingStubComponent,
          },
          {
            path: '**',
            redirectTo: 'publishing',
          },
        ]),
      ],
    }).compileComponents();

    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
  });

  it('redirects unauthenticated users to login', async () => {
    await harness.navigateByUrl('/publishing', LoginPage);

    const page = harness.routeNativeElement as HTMLElement;
    expect(page.textContent).toContain('Login with email');
    expect(page.querySelector('button.login-page__button--primary')).not.toBeNull();
  });

  it('opens the email login form from the chooser', async () => {
    await harness.navigateByUrl('/login', LoginPage);

    const page = harness.routeNativeElement as HTMLElement;
    const emailButton = page.querySelector<HTMLButtonElement>('button.login-page__button--primary');

    expect(emailButton).not.toBeNull();

    emailButton!.click();
    await settleHarness(harness);

    const updatedPage = harness.routeNativeElement as HTMLElement;
    expect(updatedPage.querySelector('input[placeholder="Email Address*"]')).not.toBeNull();
    expect(updatedPage.querySelector('input[type="password"]')).not.toBeNull();
    expect(updatedPage.querySelector('button[type="submit"]')).not.toBeNull();
  });

  it('creates an account and returns to login without signing in', async () => {
    await harness.navigateByUrl('/create-account', CreateAccountPage);
    const page = harness.routeNativeElement as HTMLElement;
    const inputs = page.querySelectorAll<HTMLInputElement>('input');

    expect(inputs.length).toBe(4);

    inputs[0].value = 'Jordan Carter';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = 'jordan@buzzer.dev';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[2].value = 'supersecret';
    inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[3].value = 'supersecret';
    inputs[3].dispatchEvent(new Event('input', { bubbles: true }));

    page.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const req = http.expectOne(REGISTER_URL);
    expect(req.request.body).toEqual({
      name: 'Jordan Carter',
      email: 'jordan@buzzer.dev',
      password: 'supersecret',
    });
    req.flush({
      user: {
        id: 'user-new',
        email: 'jordan@buzzer.dev',
        name: 'Jordan Carter',
        role: 'organisation',
      },
      token: 'new-fake-jwt',
    });

    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(false);
    expect(harness.routeNativeElement?.textContent).toContain('Login with email');
  });

  it('logs in and opens the protected publishing route', async () => {
    await harness.navigateByUrl('/login', LoginPage);
    const page = harness.routeNativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('button.login-page__button--primary')?.click();
    await settleHarness(harness);

    const updatedPage = harness.routeNativeElement as HTMLElement;
    const email = updatedPage.querySelector<HTMLInputElement>('input[type="email"]');
    const password = updatedPage.querySelector<HTMLInputElement>('input[type="password"]');
    const submit = updatedPage.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(email).not.toBeNull();
    expect(password).not.toBeNull();
    expect(submit).not.toBeNull();

    email!.value = 'admin@buzzer.dev';
    email!.dispatchEvent(new Event('input', { bubbles: true }));
    password!.value = 'admin123';
    password!.dispatchEvent(new Event('input', { bubbles: true }));
    submit!.click();

    const req = http.expectOne(LOGIN_URL);
    req.flush({
      user: {
        id: 'user-admin',
        email: 'admin@buzzer.dev',
        name: 'Admin User',
        role: 'admin',
      },
      token: 'fake-jwt',
    });
    await settleHarness(harness);
    await settleHarness(harness);
    const featureReq = http.expectOne(FEATURE_ACCESS_URL);
    featureReq.flush({
      access: DEFAULT_FEATURE_ACCESS,
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Publishing area');
  });

  it('routes a content moderator to Arena Set after login', async () => {
    await harness.navigateByUrl('/login', LoginPage);
    const page = harness.routeNativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('button.login-page__button--primary')?.click();
    await settleHarness(harness);

    const updatedPage = harness.routeNativeElement as HTMLElement;
    const email = updatedPage.querySelector<HTMLInputElement>('input[type="email"]');
    const password = updatedPage.querySelector<HTMLInputElement>('input[type="password"]');
    const submit = updatedPage.querySelector<HTMLButtonElement>('button[type="submit"]');

    email!.value = 'moderator@buzzer.dev';
    email!.dispatchEvent(new Event('input', { bubbles: true }));
    password!.value = 'moderator123';
    password!.dispatchEvent(new Event('input', { bubbles: true }));
    submit!.click();

    const req = http.expectOne(LOGIN_URL);
    req.flush({
      user: {
        id: 'user-moderator',
        email: 'moderator@buzzer.dev',
        name: 'Content Moderator',
        role: 'content_moderator',
      },
      token: 'moderator-jwt',
    });
    await settleHarness(harness);
    await settleHarness(harness);
    const featureReq = http.expectOne(FEATURE_ACCESS_URL);
    featureReq.flush({
      access: DEFAULT_FEATURE_ACCESS,
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Arena Set area');

    await harness.navigateByUrl('/publishing', ArenaSetStubComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Arena Set area');
  });

  it('routes an organisation user to the organisation portal after login', async () => {
    await harness.navigateByUrl('/login', LoginPage);
    const page = harness.routeNativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('button.login-page__button--primary')?.click();
    await settleHarness(harness);

    const updatedPage = harness.routeNativeElement as HTMLElement;
    const email = updatedPage.querySelector<HTMLInputElement>('input[type="email"]');
    const password = updatedPage.querySelector<HTMLInputElement>('input[type="password"]');
    const submit = updatedPage.querySelector<HTMLButtonElement>('button[type="submit"]');

    email!.value = 'org@buzzer.dev';
    email!.dispatchEvent(new Event('input', { bubbles: true }));
    password!.value = 'organisation123';
    password!.dispatchEvent(new Event('input', { bubbles: true }));
    submit!.click();

    const req = http.expectOne(LOGIN_URL);
    req.flush({
      user: {
        id: 'user-org',
        email: 'org@buzzer.dev',
        name: 'Organisation User',
        role: 'organisation',
      },
      token: 'organisation-jwt',
    });
    await settleHarness(harness);
    await settleHarness(harness);
    const featureReq = http.expectOne(FEATURE_ACCESS_URL);
    featureReq.flush({
      access: DEFAULT_FEATURE_ACCESS,
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Organisation area');

    await harness.navigateByUrl('/publishing', OrganisationStubComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Organisation area');
  });

  it('routes a regular user to the no-access screen after login', async () => {
    await harness.navigateByUrl('/login', LoginPage);
    const page = harness.routeNativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('button.login-page__button--primary')?.click();
    await settleHarness(harness);

    const updatedPage = harness.routeNativeElement as HTMLElement;
    const email = updatedPage.querySelector<HTMLInputElement>('input[type="email"]');
    const password = updatedPage.querySelector<HTMLInputElement>('input[type="password"]');
    const submit = updatedPage.querySelector<HTMLButtonElement>('button[type="submit"]');

    email!.value = 'visitor@buzzer.dev';
    email!.dispatchEvent(new Event('input', { bubbles: true }));
    password!.value = 'visitor123';
    password!.dispatchEvent(new Event('input', { bubbles: true }));
    submit!.click();

    const req = http.expectOne(LOGIN_URL);
    req.flush({
      user: {
        id: 'user-visitor',
        email: 'visitor@buzzer.dev',
        name: 'Visitor One',
        role: 'regular user',
      },
      token: 'visitor-jwt',
    });
    await settleHarness(harness);
    await settleHarness(harness);
    const featureReq = http.expectOne(FEATURE_ACCESS_URL);
    featureReq.flush({
      access: DEFAULT_FEATURE_ACCESS,
      updatedAt: '2026-06-23T00:00:00.000Z',
    });
    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('This account cannot use the console');
  });

  it('shows an error when login details are invalid', async () => {
    await harness.navigateByUrl('/login', LoginPage);
    const page = harness.routeNativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>('button.login-page__button--primary')?.click();
    await settleHarness(harness);

    const updatedPage = harness.routeNativeElement as HTMLElement;
    const email = updatedPage.querySelector<HTMLInputElement>('input[type="email"]');
    const password = updatedPage.querySelector<HTMLInputElement>('input[type="password"]');
    const submit = updatedPage.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(email).not.toBeNull();
    expect(password).not.toBeNull();
    expect(submit).not.toBeNull();

    email!.value = 'admin@buzzer.dev';
    email!.dispatchEvent(new Event('input', { bubbles: true }));
    password!.value = 'wrong-password';
    password!.dispatchEvent(new Event('input', { bubbles: true }));
    submit!.click();

    const req = http.expectOne(LOGIN_URL);
    req.flush(
      { error: { message: 'Invalid email or password.' } },
      { status: 401, statusText: 'Unauthorized' },
    );

    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(false);
    expect(harness.routeNativeElement?.textContent).toContain('Invalid email or password.');
    expect(harness.routeNativeElement?.querySelector('input[placeholder="Email Address*"]')).not.toBeNull();
  });

  it('shows an error when registration fails', async () => {
    await harness.navigateByUrl('/create-account', CreateAccountPage);
    const page = harness.routeNativeElement as HTMLElement;
    const inputs = page.querySelectorAll<HTMLInputElement>('input');

    inputs[0].value = 'Jordan Carter';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = 'jordan@buzzer.dev';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[2].value = 'supersecret';
    inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[3].value = 'supersecret';
    inputs[3].dispatchEvent(new Event('input', { bubbles: true }));

    page.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const req = http.expectOne(REGISTER_URL);
    expect(req.request.body).toEqual({
      name: 'Jordan Carter',
      email: 'jordan@buzzer.dev',
      password: 'supersecret',
    });
    req.flush(
      { error: { message: 'Email already registered.' } },
      { status: 409, statusText: 'Conflict' },
    );

    await settleHarness(harness);

    expect(auth.isAuthenticated()).toBe(false);
    expect(harness.routeNativeElement?.textContent).toContain('Email already registered.');
    expect(harness.routeNativeElement?.textContent).toContain('Create a new account');
  });
});
