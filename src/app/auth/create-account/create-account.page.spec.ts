import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../auth.service';
import { CreateAccountPage } from './create-account.page';

describe('CreateAccountPage', () => {
  let authSpy: { register$: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authSpy = {
      register$: vi.fn().mockReturnValue(
        of({ id: '1', email: 'jordan@buzzer.dev', displayName: 'Jordan Carter', role: 'organisation' }),
      ),
    };

    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: authSpy },
      ],
    }).compileComponents();
  });

  it('renders the create account form', () => {
    const fixture = TestBed.createComponent(CreateAccountPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Create a new account');
    expect(fixture.nativeElement.textContent).toContain('Create account');
  });

  it('shows validation errors for incomplete input', () => {
    const fixture = TestBed.createComponent(CreateAccountPage);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const form = page.querySelector('form');

    form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(page.textContent).toContain('Full name is required');
    expect(page.textContent).toContain('Email is required');
    expect(page.textContent).toContain('Password must be at least 8 characters');
    expect(authSpy.register$).not.toHaveBeenCalled();
  });

  it('shows a mismatch error when passwords differ', () => {
    const fixture = TestBed.createComponent(CreateAccountPage);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const inputs = page.querySelectorAll<HTMLInputElement>('input');

    inputs[0].value = 'Jordan Carter';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = 'jordan@buzzer.dev';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[2].value = 'supersecret';
    inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[3].value = 'differentsecret';
    inputs[3].dispatchEvent(new Event('input', { bubbles: true }));

    const submit = page.querySelector<HTMLButtonElement>('button[type="submit"]');
    submit?.click();
    fixture.detectChanges();

    expect(page.textContent).toContain('Passwords do not match');
  });

  it('calls register and routes to login on success', async () => {
    const fixture = TestBed.createComponent(CreateAccountPage);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const inputs = page.querySelectorAll<HTMLInputElement>('input');

    inputs[0].value = 'Jordan Carter';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = 'jordan@buzzer.dev';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[2].value = 'supersecret';
    inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[3].value = 'supersecret';
    inputs[3].dispatchEvent(new Event('input', { bubbles: true }));

    const form = page.querySelector('form');
    form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authSpy.register$).toHaveBeenCalledWith('Jordan Carter', 'jordan@buzzer.dev', 'supersecret');
    expect(navigateSpy).toHaveBeenCalledWith('/login');
  });

  it('shows error message when register fails', async () => {
    authSpy.register$.mockReturnValue(throwError(() => new Error('Email already registered.')));

    const fixture = TestBed.createComponent(CreateAccountPage);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const inputs = page.querySelectorAll<HTMLInputElement>('input');

    inputs[0].value = 'Jordan Carter';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = 'jordan@buzzer.dev';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[2].value = 'supersecret';
    inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[3].value = 'supersecret';
    inputs[3].dispatchEvent(new Event('input', { bubbles: true }));

    const form = page.querySelector('form');
    form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Email already registered.');
  });
});
