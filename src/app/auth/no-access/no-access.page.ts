import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../auth.service';

@Component({
  selector: 'app-no-access-page',
  standalone: true,
  template: `
    <section class="no-access">
      <p class="no-access__eyebrow">Access denied</p>
      <h1 class="no-access__title">This account cannot use the console</h1>
      <p class="no-access__message">
        Your login is valid, but it does not have access to moderation tools.
      </p>
      <button type="button" class="no-access__button" (click)="signOut()">Sign out</button>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .no-access {
        display: grid;
        gap: 12px;
        justify-items: center;
        align-content: center;
        min-height: 60vh;
        padding: 24px;
        text-align: center;
        color: var(--color-text);
      }

      .no-access__eyebrow {
        margin: 0;
        color: var(--color-accent);
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .no-access__title {
        margin: 0;
        font-size: 1.5rem;
      }

      .no-access__message {
        margin: 0;
        max-width: 420px;
        color: var(--color-text-muted);
        line-height: 1.5;
      }

      .no-access__button {
        margin-top: 8px;
        border: 0;
        border-radius: 8px;
        padding: 10px 18px;
        background: var(--color-accent);
        color: var(--color-on-accent);
        font: inherit;
        font-size: 0.9rem;
        font-weight: 600;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoAccessPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected signOut(): void {
    this.auth.signOut();
    void this.router.navigateByUrl('/login');
  }
}
