import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, switchMap } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';

import { LoggerService } from '../../../common/services/logger.service';
import { OrganisationApi } from '../../services/organisation-api.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-org-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private readonly orgApi = inject(OrganisationApi);
  private readonly logger = inject(LoggerService);

  // We will flatten it using computed signals based on resolvedData.
  // Wait, let's keep it extremely simple: just subscribe to the forkJoin inside the constructor,
  // or use simple signals that update when the observables resolve.
  protected readonly clubName = signal<string | null>(null);
  protected readonly clubType = signal<string | null>(null);
  protected readonly squadCount = signal<number>(0);
  protected readonly staffCount = signal<number>(0);
  protected readonly arenaCount = signal<number>(0);
  protected readonly loading = signal(true);

  constructor() {
    this.orgApi.getOrganisation$().pipe(
      switchMap((org) => {
        this.clubName.set(org.name);
        this.clubType.set(org.type);
        return forkJoin({
          squad: this.orgApi.listSquad$(org.id).pipe(catchError(() => of([]))),
          staff: this.orgApi.listStaff$(org.id).pipe(catchError(() => of([]))),
          arenas: this.orgApi.listArenas$(org.id).pipe(catchError(() => of([]))),
        });
      }),
      catchError((err) => {
        this.logger.error('Failed to load dashboard metrics.', err);
        return of({ squad: [], staff: [], arenas: [] });
      })
    ).subscribe({
      next: (res) => {
        this.squadCount.set(res.squad.length);
        this.staffCount.set(res.staff.length);
        this.arenaCount.set(res.arenas.length);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
