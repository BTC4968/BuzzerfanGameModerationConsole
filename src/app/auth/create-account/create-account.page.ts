import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../auth.service';

@Component({
  selector: 'app-create-account-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-account.page.html',
  styleUrl: './create-account.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateAccountPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected readonly form = this.fb.group(
    {
      displayName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordsMatchValidator] },
  );

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected canSubmit(): boolean {
    return this.form.valid && !this.isSubmitting();
  }

  protected describedBy(name: 'displayName' | 'email' | 'password' | 'confirmPassword'): string | null {
    const ids: string[] = [];

    if (this.showFieldError(name)) {
      ids.push(`${name}-error`);
    }

    if (name === 'confirmPassword' && this.showPasswordMismatch()) {
      ids.push('confirmPassword-mismatch');
    }

    return ids.length > 0 ? ids.join(' ') : null;
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.form.invalid) {
      return;
    }

    this.isSubmitting.set(true);

    try {
      const { displayName, email, password } = this.form.getRawValue();
      await firstValueFrom(this.auth.register$(displayName, email, password));
      void this.router.navigateByUrl('/login');
    } catch (error: unknown) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to create account.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected showFieldError(name: 'displayName' | 'email' | 'password' | 'confirmPassword'): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  protected showPasswordMismatch(): boolean {
    const confirm = this.form.get('confirmPassword');
    return this.form.hasError('passwordMismatch') && !!confirm && (confirm.touched || confirm.dirty);
  }
}

const passwordsMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordMismatch: true };
};
