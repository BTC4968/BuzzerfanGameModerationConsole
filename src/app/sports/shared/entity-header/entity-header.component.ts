import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { OnboardedBadgeComponent } from '../onboarded-badge/onboarded-badge.component';
import { SportsIconComponent } from '../sports-icon/sports-icon.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

export interface EntityHeaderInput {
  readonly emoji: string | null;
  readonly badge: string | null;
  readonly title: string;
  readonly onboarded: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly onboardedAt: string | null;
  readonly accentColor?: string | null;
}

@Component({
  selector: 'app-entity-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OnboardedBadgeComponent, SportsIconComponent, TranslatePipe],
  templateUrl: './entity-header.component.html',
  styleUrl: './entity-header.component.scss',
})
export class EntityHeaderComponent {
  readonly data = input.required<EntityHeaderInput>();
  readonly toggleOnboarded = output<void>();
  readonly edit = output<void>();

  protected formatDate(iso: string | null): string {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}
