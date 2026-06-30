import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap } from 'rxjs/operators';
import { of } from 'rxjs';

import { LoggerService } from '../../../common/services/logger.service';
import { OrganisationApi } from '../../services/organisation-api.service';
import { Game } from '../../../game-mapper/models/game.model';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-org-arenas',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './arenas.page.html',
  styleUrl: './arenas.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArenasPage {
  private readonly orgApi = inject(OrganisationApi);
  private readonly router = inject(Router);
  private readonly logger = inject(LoggerService);

  protected readonly arenas = signal<readonly Game[]>([]);
  protected readonly loading = signal(true);

  protected organisationId = 'org-001';

  constructor() {
    this.loadArenas();
  }

  protected loadArenas(): void {
    this.loading.set(true);
    this.orgApi.getOrganisation$().pipe(
      switchMap((org) => {
        this.organisationId = org.id;
        return this.orgApi.listArenas$(org.id);
      }),
      catchError((err) => {
        this.logger.error('Failed to load arenas.', err);
        return of([]);
      })
    ).subscribe({
      next: (data) => {
        this.arenas.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected onRowClick(arena: Game): void {
    void this.router.navigate(['/organisation/arenas', arena.id]);
  }

  protected formatStartingAt(arena: Game): string {
    if (arena.status === 'in_progress') {
      return 'Live Now';
    }
    const date = new Date(arena.scheduledAt);
    if (Number.isNaN(date.getTime())) return arena.scheduledAt;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    let hours = date.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 should be 12
    const mins = String(date.getMinutes()).padStart(2, '0');

    return `${day}.${month}.${year}. at ${String(hours).padStart(2, '0')}:${mins}${ampm}`;
  }
}
