import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../auth.service';
import { FeatureAccessService } from '../feature-access.service';
import { LoginBrandComponent } from './login-brand/login-brand.component';

type LoginMode = 'chooser' | 'email';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, LoginBrandComponent],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly featureAccess = inject(FeatureAccessService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);

  protected readonly mode = signal<LoginMode>('chooser');
  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly passwordVisible = signal(false);

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected showEmailForm(): void {
    this.errorMessage.set(null);
    this.mode.set('email');
  }

  protected showChooser(): void {
    this.errorMessage.set(null);
    this.mode.set('chooser');
  }

  protected showFieldError(name: 'email' | 'password'): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  protected describedBy(name: 'email' | 'password'): string | null {
    return this.showFieldError(name) ? `login-${name}-error` : null;
  }

  protected async submit(): Promise<void> {
    this.errorMessage.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.isSubmitting.set(true);

    try {
      await firstValueFrom(
        this.auth.signIn$(this.form.getRawValue().email, this.form.getRawValue().password),
      );
      await firstValueFrom(this.featureAccess.loadIfNeeded$());
      await this.router.navigateByUrl(this.featureAccess.getLandingPath());
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to sign in.');
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
