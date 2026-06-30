import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, switchMap } from 'rxjs/operators';
import { of } from 'rxjs';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { LoggerService } from '../../../common/services/logger.service';
import { AuthService } from '../../../auth/auth.service';
import { OrganisationApi } from '../../services/organisation-api.service';
import { Game } from '../../../game-mapper/models/game.model';

interface MapperActivity {
  readonly id: string;
  readonly time: string;
  readonly player: string;
  readonly team: string;
  readonly action: string;
  readonly outcome: string;
  readonly zone: string;
  readonly mapper: string;
}

// TODO: replace with live data
const MOCK_MAPPER_ACTIVITIES: readonly MapperActivity[] = [
  { id: 'ma-1', time: '27:43', player: 'Erling Haaland', team: 'FC Palm City', action: 'Shot', outcome: 'Complete', zone: 'C2', mapper: 'Djani Cviko' },
  { id: 'ma-2', time: '32:15', player: 'Kevin De Bruyne', team: 'FC Palm City', action: 'Pass', outcome: 'Incomplete', zone: 'LC1', mapper: 'Djani Cviko' },
  { id: 'ma-3', time: '35:50', player: 'Phil Foden', team: 'FC Palm City', action: 'Shot', outcome: 'Complete', zone: 'L3', mapper: 'Djani Cviko' },
  { id: 'ma-4', time: '40:12', player: 'Marcus Rashford', team: 'Riverside Rovers', action: 'Dribble', outcome: 'Blocked', zone: 'RC4', mapper: 'Djani Cviko' },
  { id: 'ma-5', time: '45:00', player: 'João Cancelo', team: 'FC Palm City', action: 'Pass', outcome: 'Complete', zone: 'RC2', mapper: 'Djani Cviko' },
];

import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-arena-details',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './arena-details.page.html',
  styleUrl: './arena-details.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArenaDetailsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly orgApi = inject(OrganisationApi);
  private readonly logger = inject(LoggerService);
  protected readonly auth = inject(AuthService);
  private sanitizer = inject(DomSanitizer);

  protected readonly arena = signal<Game | null>(null);
  protected readonly loading = signal(true);
  protected readonly mapperLogs = signal<readonly MapperActivity[]>(MOCK_MAPPER_ACTIVITIES);

  // Stubs data
  // TODO: replace with live data
  protected readonly sponsors = signal([
    { level: 'Basic', description: 'Corner logo, half-time ad, intro ad, outro ad', cost: '$400' },
    { level: 'Extended', description: 'Speaker mention, logo on the field', cost: '$900' },
    { level: 'Premium', description: 'Product at event, announcement ad', cost: '$3,500' },
    { level: 'Basic', description: 'Top player with the product, merch on the event', cost: '$10,000' },
  ]);

  // TODO: replace with live data
  protected readonly socialItems = signal([
    { title: 'Announcement', date: '30.05.2026. at 10:00AM', active: true },
    { title: 'Results', date: 'No data', active: false },
    { title: 'Top Player', date: 'No data', active: false },
    { title: 'Highlights', date: 'No data', active: false },
  ]);

  protected organisationId = 'org-001';
  protected safeVideoUrl: SafeResourceUrl | null = null;

  // Edit dialogs. The arena banner fields and the sponsor tiers are edited in a
  // modal and committed back to the local signals. The sponsor data is mock and
  // the arena edit is not yet persisted to the backend, so these update the view
  // only for now.
  protected readonly arenaEditOpen = signal(false);
  protected readonly arenaDraft = signal<{ title: string; venueName: string; venueLocation: string }>(
    { title: '', venueName: '', venueLocation: '' },
  );

  protected readonly sponsorEditOpen = signal(false);
  protected readonly sponsorDraft = signal<{ level: string; description: string; cost: string }[]>([]);
  protected readonly isAdmin = this.auth.isAdmin;

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const gameId = params.get('gameId');
      if (gameId) {
        this.loadArena(gameId);
      } else {
        this.loading.set(false);
      }
    });
  }

  private loadArena(gameId: string): void {
    this.loading.set(true);
    this.orgApi.getOrganisation$().pipe(
      switchMap((org) => {
        this.organisationId = org.id;
        return this.orgApi.listArenas$(org.id).pipe(
          map((list) => list.find((g) => g.id === gameId) ?? null)
        );
      }),
      catchError((err) => {
        this.logger.error('Failed to load arena.', err);
        return of(null);
      })
    ).subscribe({
      next: (game) => {
        this.arena.set(game);
        if (game?.videoUrl) {
          const embedUrl = this.convertToEmbed(game.videoUrl);
          this.safeVideoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
  private convertToEmbed(url: string): string {
    return url.replace('watch?v=', 'embed/');
  }
  protected trackByLogId(_index: number, log: MapperActivity): string {
    return log.id;
  }

  protected openArenaEdit(): void {
    const arena = this.arena();
    this.arenaDraft.set({
      title: arena?.title ?? '',
      venueName: arena?.venueName ?? '',
      venueLocation: arena?.venueLocation ?? '',
    });
    this.arenaEditOpen.set(true);
  }

  protected closeArenaEdit(): void {
    this.arenaEditOpen.set(false);
  }

  protected updateArenaField(field: 'title' | 'venueName' | 'venueLocation', value: string): void {
    this.arenaDraft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected saveArena(): void {
    const arena = this.arena();
    if (arena) {
      const draft = this.arenaDraft();
      this.arena.set({
        ...arena,
        title: draft.title.trim() || arena.title,
        venueName: draft.venueName.trim() || null,
        venueLocation: draft.venueLocation.trim() || null,
      });
    }
    this.arenaEditOpen.set(false);
  }

  protected openSponsorEdit(): void {
    this.sponsorDraft.set(this.sponsors().map((sponsor) => ({ ...sponsor })));
    this.sponsorEditOpen.set(true);
  }

  protected closeSponsorEdit(): void {
    this.sponsorEditOpen.set(false);
  }

  protected updateSponsorField(
    index: number,
    field: 'level' | 'description' | 'cost',
    value: string,
  ): void {
    this.sponsorDraft.update((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  }

  protected saveSponsors(): void {
    this.sponsors.set(this.sponsorDraft().map((sponsor) => ({ ...sponsor })));
    this.sponsorEditOpen.set(false);
  }
}
