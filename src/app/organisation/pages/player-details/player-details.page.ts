import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

import { LoggerService } from '../../../common/services/logger.service';
import { OrganisationApi } from '../../services/organisation-api.service';
import { AthleteProfile } from '../../models/athlete.model';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-player-details',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './player-details.page.html',
  styleUrl: './player-details.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayerDetailsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly orgApi = inject(OrganisationApi);
  private readonly logger = inject(LoggerService);

  protected readonly player = signal<AthleteProfile | null>(null);
  protected readonly loading = signal<boolean>(true);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const userId = params.get('userId');
      if (userId) {
        this.loadProfile(userId);
      } else {
        this.loading.set(false);
      }
    });
  }

  private loadProfile(userId: string): void {
    this.loading.set(true);
    this.orgApi
      .getAthlete$(userId)
      .pipe(
        catchError((err) => {
          this.loading.set(false);
          this.logger.error('Failed to load athlete profile.', err);
          return of(null);
        }),
      )
      .subscribe({
        next: (profile) => {
          this.player.set(profile);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected formatBirthDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  protected formatHistoryDate(dateStr: string): string {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }
}
