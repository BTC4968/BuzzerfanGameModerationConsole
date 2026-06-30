import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';

import { SocialPlatform, SOCIAL_PLATFORMS } from '../models/publishing.model';
import { OAuthCoordinator } from './oauth-coordinator.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="callback">
      <h2 class="callback__title">Finalising connection</h2>
      <p class="callback__status">{{ message() }}</p>
    </section>
  `,
  styles: [
    `
      .callback {
        display: grid;
        place-content: center;
        gap: 12px;
        padding: 12vh 24px;
        text-align: center;
      }
      .callback__title {
        margin: 0;
        font-size: 1.25rem;
      }
      .callback__status {
        margin: 0;
        color: var(--color-fg-muted, #6b7280);
      }
    `,
  ],
})
export class OAuthCallbackComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly coordinator = inject(OAuthCoordinator);

  protected readonly message = signal('Verifying...');

  private readonly platform = toSignal(
    this.route.paramMap.pipe(map((p) => normalisePlatform(p.get('platform')))),
    { initialValue: null as SocialPlatform | null },
  );

  constructor() {
    queueMicrotask(() => this.run());
  }

  private async run(): Promise<void> {
    const platform = this.platform();
    if (platform === null) {
      this.message.set('Unknown platform in callback URL');
      return;
    }
    const params = this.route.snapshot.queryParamMap;
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');

    if (error !== null) {
      this.message.set(`Provider returned ${error}`);
      return;
    }
    if (code === null || state === null) {
      this.message.set('Missing code or state in callback');
      return;
    }

    try {
      await this.coordinator.completeAuthorization(platform, code, state);
      this.message.set('Connected. Redirecting...');
      await this.router.navigateByUrl('/publishing');
    } catch (err) {
      this.message.set(`Connection failed: ${describeError(err)}`);
    }
  }
}

function describeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as { error?: string; message?: string } | string | null;
    if (typeof body === 'string' && body.length > 0) {
      return body;
    }
    if (body !== null && typeof body === 'object') {
      return body.error ?? body.message ?? `Request failed (HTTP ${err.status})`;
    }
    return err.message || `Request failed (HTTP ${err.status})`;
  }
  return err instanceof Error ? err.message : 'Unknown error';
}

function normalisePlatform(value: string | null): SocialPlatform | null {
  if (value === null) {
    return null;
  }
  const upper = value.toUpperCase();
  return SOCIAL_PLATFORMS.includes(upper as SocialPlatform) ? (upper as SocialPlatform) : null;
}
