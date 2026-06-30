import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="not-found">
      <p class="not-found__code">404</p>
      <h1 class="not-found__title">Page not found</h1>
      <p class="not-found__message">
        The page you are looking for does not exist or may have been moved.
      </p>
      <a class="not-found__link" [routerLink]="homeLink()">Back to home</a>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .not-found {
        display: grid;
        gap: 12px;
        justify-items: center;
        align-content: center;
        text-align: center;
        min-height: 60vh;
        padding: 24px;
        color: var(--color-text);
      }

      .not-found__code {
        margin: 0;
        font-size: 4rem;
        font-weight: 700;
        line-height: 1;
        color: var(--color-accent);
      }

      .not-found__title {
        margin: 0;
        font-size: 1.5rem;
      }

      .not-found__message {
        margin: 0;
        max-width: 420px;
        color: var(--color-text-muted);
        font-size: 0.9rem;
        line-height: 1.5;
      }

      .not-found__link {
        margin-top: 8px;
        padding: 9px 18px;
        border-radius: 8px;
        background: var(--color-accent);
        color: var(--color-on-accent);
        font-size: 0.85rem;
        font-weight: 600;
        text-decoration: none;
      }

      .not-found__link:hover {
        opacity: 0.9;
      }
    `,
  ],
})
export class NotFoundComponent {
  protected readonly homeLink = computed(() => '/');
}
