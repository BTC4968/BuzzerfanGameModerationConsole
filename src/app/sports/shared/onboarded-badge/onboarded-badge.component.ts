import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { SportsIconComponent } from '../sports-icon/sports-icon.component';

@Component({
  selector: 'app-onboarded-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SportsIconComponent],
  template: `
    <span
      class="onboarded"
      [class.onboarded--on]="onboarded()"
      [attr.aria-label]="onboarded() ? 'Onboarded' : 'Pending'"
      [title]="onboarded() ? 'Onboarded' : 'Pending review'"
    >
      <app-sports-icon
        [name]="onboarded() ? 'check_circle' : 'radio_button_unchecked'"
      />
    </span>
  `,
  styles: [
    `
      .onboarded {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        color: var(--color-text-subtle);
      }

      .onboarded--on {
        color: var(--color-success);
      }
      app-sports-icon {
        font-size: 18px;
      }
    `,
  ],
})
export class OnboardedBadgeComponent {
  readonly onboarded = input.required<boolean>();
}
