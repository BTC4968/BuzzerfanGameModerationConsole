import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  QueryList,
  ViewChild,
  ViewChildren,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { firstValueFrom, Observable, Subject } from 'rxjs';

import { PreviewCardComponent, PreviewData } from './components/preview-card/preview-card.component';
import { ImageGeneratorService } from './services/image-generator.service';
import { ArenaClub, ArenaLeague, ClubsApi } from './services/clubs-api.service';
import { ARENA_MOCK_DATA, ArenaBackground } from './mock/arena-set.mock';
import {
  PublishResult,
  PublishablePost,
  SocialPlatform,
} from '../models/publishing.model';
import { PublishingService } from '../services/publishing.service';
import { PostDraftService } from '../services/post-draft.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../sports/shared/confirm-dialog/confirm-dialog.component';
import { I18nService } from '../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { TournamentService } from '../../tournament/services/tournament.service';
import { TournamentApiService } from '../../tournament/services/tournament-api.service';
import { TournamentSummary } from '../../tournament/services/tournament-api.models';

const PLATFORM_LABEL: Record<SocialPlatform, string> = {
  FACEBOOK: 'Facebook Page',
  INSTAGRAM: 'Instagram Business',
  LINKEDIN: 'LinkedIn',
  REDDIT: 'Reddit',
  WHATSAPP: 'WhatsApp',
  X: 'X (Twitter)',
};

@Component({
  selector: 'app-arena-set',
  standalone: true,
  imports: [CommonModule, PreviewCardComponent, ConfirmDialogComponent, TranslatePipe],
  templateUrl: './arena-set.component.html',
  styleUrl: './arena-set.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArenaSetComponent {
  private readonly generator = inject(ImageGeneratorService);
  private readonly publishing = inject(PublishingService);
  private readonly clubsApi = inject(ClubsApi);
  private readonly drafts = inject(PostDraftService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  protected readonly tournament = inject(TournamentService);
  private readonly tournamentApi = inject(TournamentApiService);
  private isSubmitting = false;

  // Tournament selection states
  protected readonly tournaments = signal<readonly TournamentSummary[]>([]);
  protected readonly tournamentSearch = signal('');
  protected readonly showTournamentList = signal(false);
  protected readonly showAllTournament = signal(false);

  protected readonly filteredTournaments = computed(() => {
    if (this.showAllTournament()) return this.tournaments();
    const query = this.tournamentSearch().toLowerCase();
    return this.tournaments().filter((t) => t.name.toLowerCase().includes(query));
  });

  // Tabs state
  protected readonly activeTab = signal<'single' | 'tournament'>('single');

  // Tournament poster inputs
  protected readonly tournamentTitleInput = signal('');
  protected readonly tournamentLayout = signal<'overview' | 'standings' | 'bracket'>('overview');

  protected readonly clubs = signal<readonly ArenaClub[]>([]);
  protected readonly leagues = signal<readonly ArenaLeague[]>([]);
  private readonly allClubs = signal<readonly ArenaClub[]>([]);

  constructor() {
    this.clubsApi.listLeagues$().subscribe((leagues) => {
      this.leagues.set(leagues);
      if (leagues.length > 0 && this.selectedLeagueId() === null) {
        this.applyLeague(leagues[0].id, leagues[0].name);
      }
    });

    this.clubsApi.listClubs$().subscribe((clubs) => {
      this.allClubs.set(clubs);
    });

    this.tournamentApi.listTournaments$({ page: 1, pageSize: 100 }).subscribe({
      next: (res) => {
        this.tournaments.set(res.data);
      },
      error: () => this.tournaments.set([]),
    });
  }

  private applyLeague(leagueId: string, leagueName: string): void {
    this.selectedLeagueId.set(leagueId);
    this.leagueSearch.set(leagueName);
    this.clubsApi.listClubsByLeague$(leagueId).subscribe((clubs) => this.clubs.set(clubs));
  }

  @ViewChild('team1Wrapper') team1Wrapper!: ElementRef;
  @ViewChild('team2Wrapper') team2Wrapper!: ElementRef;
  @ViewChild('leagueWrapper') leagueWrapper!: ElementRef;
  @ViewChild('divisionWrapper') divisionWrapper!: ElementRef;
  @ViewChild('tzWrapper') tzWrapper!: ElementRef;
  @ViewChild('tournamentWrapper') tournamentWrapper!: ElementRef;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    if (this.team1Wrapper && !this.team1Wrapper.nativeElement.contains(target)) {
      this.showTeam1List.set(false);
    }
    if (this.team2Wrapper && !this.team2Wrapper.nativeElement.contains(target)) {
      this.showTeam2List.set(false);
    }
    if (this.leagueWrapper && !this.leagueWrapper.nativeElement.contains(target)) {
      this.showLeagueList.set(false);
    }
    if (this.divisionWrapper && !this.divisionWrapper.nativeElement.contains(target)) {
      this.showDivisionList.set(false);
    }
    if (this.tzWrapper && !this.tzWrapper.nativeElement.contains(target)) {
      this.showTimezoneList.set(false);
    }
    if (this.tournamentWrapper && !this.tournamentWrapper.nativeElement.contains(target)) {
      this.showTournamentList.set(false);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeyDown(event: KeyboardEvent): void {
    if (this.expandedRatio() === null) {
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.navigatePreview('prev');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.navigatePreview('next');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.expandedRatio.set(null);
    }
  }

  @ViewChildren(PreviewCardComponent) cards!: QueryList<PreviewCardComponent>;

  // --- UI State ---
  protected readonly selectedRatio = signal<string>('9:16');
  protected readonly expandedRatio = signal<string | null>(null);
  protected readonly ratiosList: readonly string[] = ['9:16', '3:4', '1:1', '16:9'];
  protected readonly backgrounds = signal<ArenaBackground[]>(ARENA_MOCK_DATA.backgrounds);
  protected readonly selectedBackground = signal<string>(ARENA_MOCK_DATA.backgrounds[0].value);
  protected readonly defaultBackground = ARENA_MOCK_DATA.backgrounds[0].value;

  // --- Section 1: Event Info ---
  protected readonly eventName = signal(ARENA_MOCK_DATA.defaultMatch.eventName);
  protected readonly date = signal(ARENA_MOCK_DATA.defaultMatch.date);
  protected readonly timezoneSearch = signal(ARENA_MOCK_DATA.defaultMatch.timezone);
  protected readonly time = signal(ARENA_MOCK_DATA.defaultMatch.time);
  protected readonly bodyText = signal(ARENA_MOCK_DATA.defaultMatch.bodyText);

  // --- Section 2: Teams & Leagues ---
  protected readonly team1Search = signal('');
  protected readonly team2Search = signal('');
  protected readonly leagueSearch = signal('');
  protected readonly selectedLeagueId = signal<string | null>(null);
  protected readonly divisionSearch = signal('Division 1');

  protected readonly team1Logo = signal<string>('');
  protected readonly team2Logo = signal<string>('');
  protected readonly leagueLogo = signal<string>('');
  protected readonly divisionLogo = signal<string>('');

  // Clubs available for team dropdowns drill down from the selected league.
  // Until a league is picked, the dropdowns are empty so users follow the
  // intended League -> Home club / Away club order.
  protected readonly filteredTeams1 = computed(() => {
    if (this.selectedLeagueId() === null) return [];
    if (this.showAllTeam1()) return this.clubs();
    const query = this.team1Search().toLowerCase();
    return this.clubs().filter((club) => club.name.toLowerCase().includes(query));
  });
  protected readonly filteredTeams2 = computed(() => {
    if (this.selectedLeagueId() === null) return [];
    if (this.showAllTeam2()) return this.clubs();
    const query = this.team2Search().toLowerCase();
    return this.clubs().filter((club) => club.name.toLowerCase().includes(query));
  });
  protected readonly filteredLeagues = computed(() => {
    if (this.showAllLeague()) return this.leagues();
    const query = this.leagueSearch().toLowerCase();
    return this.leagues().filter((league) => league.name.toLowerCase().includes(query));
  });
  protected readonly filteredDivisions = computed(() => {
    if (this.showAllDivision()) return ARENA_MOCK_DATA.divisions;
    const query = this.divisionSearch().toLowerCase();
    return ARENA_MOCK_DATA.divisions.filter(d => d.toLowerCase().includes(query));
  });
  protected readonly filteredTimezones = computed(() => {
    if (this.showAllTimezone()) return ARENA_MOCK_DATA.timezones;
    const query = this.timezoneSearch().toLowerCase();
    return ARENA_MOCK_DATA.timezones.filter(tz => tz.toLowerCase().includes(query));
  });

  // --- Dropdown States ---
  protected readonly showTeam1List = signal(false);
  protected readonly showTeam2List = signal(false);
  protected readonly showLeagueList = signal(false);
  protected readonly showDivisionList = signal(false);
  protected readonly showTimezoneList = signal(false);

  protected readonly showAllTeam1 = signal(false);
  protected readonly showAllTeam2 = signal(false);
  protected readonly showAllLeague = signal(false);
  protected readonly showAllDivision = signal(false);
  protected readonly showAllTimezone = signal(false);

  // --- Section 3: Headers, Background & Sponsor ---
  protected readonly headerLeft = signal('MATCHDAY');
  protected readonly headerRight = signal('LIVE');
  protected readonly sponsorLogo = signal<string>('/buzzer_fan.png');
  protected readonly sponsorName = signal('Buzzer Fan');

  // --- Section 4: Left Sidebar (QR & Texts) ---
  protected readonly qrCodeLogo = signal<string>('');
  protected readonly heading = signal('Scan to join');
  protected readonly appCoverLogo = signal<string>('');


  // --- Publish flow state ---
  protected readonly publishing$ = signal(false);
  protected readonly publishResults = signal<readonly PublishResult[]>([]);
  protected readonly publishError = signal<string | null>(null);

  // --- Computed Preview Data ---
  protected readonly tournamentClubs = computed(() => {
    const selected = this.tournament.selectedClubs();
    const all = this.allClubs();
    return selected.map(c => {
      const match = all.find(ac => ac.id === c.id);
      return {
        id: c.id,
        name: c.name,
        logo: match ? match.logo : ''
      };
    });
  });

  protected readonly previewData = computed<PreviewData>(() => {
    if (this.activeTab() === 'single') {
      return {
        type: 'single',
        eventName: this.eventName(),
        date: this.date() ? this.date().split('-').reverse().join('.') : '',
        time: this.time(),
        team1: { name: this.team1Search() },
        team2: { name: this.team2Search() },
        bodyText: this.bodyText(),
        background: this.selectedBackground()
          ? (this.selectedBackground().includes('linear-gradient') || this.selectedBackground().includes('url(')
            ? this.selectedBackground()
            : `url(${this.selectedBackground()})`)
          : '',
        leagueLogo: this.leagueLogo(),
        team1Logo: this.team1Logo(),
        team2Logo: this.team2Logo(),
        headerLeft: this.headerLeft(),
        headerRight: this.headerRight(),
        divisionLogo: this.divisionLogo(),
        divisionName: this.divisionSearch(),
        sponsorLogo: this.sponsorLogo(),
        qrCodeLogo: this.qrCodeLogo(),
        text1: this.heading(),
        appCoverLogo: this.appCoverLogo(),
        leagueName: this.leagueSearch(),
        timezone: this.timezoneSearch(),
      };
    } else {
      return {
        type: 'tournament',
        eventName: this.tournamentTitleInput() || this.tournament.tournamentName(),
        tournamentName: this.tournamentTitleInput() || this.tournament.tournamentName(),
        tournamentLayout: this.tournamentLayout(),
        tournamentFormat: this.tournament.format(),
        tournamentClubs: this.tournamentClubs(),
        tournamentGroups: this.tournament.groups(),
        tournamentMatches: this.tournament.matches().map(m => ({
          ...m,
          homeTeamName: this.tournament.resolveClubName(m.homeClubId),
          awayTeamName: this.tournament.resolveClubName(m.awayClubId),
        })),
        background: this.selectedBackground()
          ? (this.selectedBackground().includes('linear-gradient') || this.selectedBackground().includes('url(')
            ? this.selectedBackground()
            : `url(${this.selectedBackground()})`)
          : '',
        headerLeft: this.headerLeft(),
        headerRight: this.headerRight(),
        sponsorLogo: this.sponsorLogo(),
        sponsorName: this.sponsorName(),
        qrCodeLogo: this.qrCodeLogo(),
        text1: this.heading(),
        appCoverLogo: this.appCoverLogo(),
        date: '',
        time: '',
        team1: { name: '' },
        team2: { name: '' },
        bodyText: '',
        leagueLogo: '',
        team1Logo: '',
        team2Logo: '',
        divisionLogo: '',
        divisionName: '',
        leagueName: '',
        timezone: '',
      };
    }
  });

  // --- UI Actions ---
  protected getLabelForRatio(ratio: string): string {
    switch (ratio) {
      case '9:16': return this.i18n.translate('arenaSet.story');
      case '3:4': return this.i18n.translate('arenaSet.portrait');
      case '1:1': return this.i18n.translate('arenaSet.square');
      case '16:9': return this.i18n.translate('arenaSet.landscape');
      default: return '';
    }
  }

  protected navigatePreview(direction: 'prev' | 'next'): void {
    const current = this.expandedRatio();
    if (!current) return;
    const currentIndex = this.ratiosList.indexOf(current);
    if (currentIndex === -1) return;

    const newIndex = direction === 'next'
      ? (currentIndex + 1) % this.ratiosList.length
      : (currentIndex - 1 + this.ratiosList.length) % this.ratiosList.length;
    this.expandedRatio.set(this.ratiosList[newIndex]);
  }

  protected selectTeam(team: ArenaClub, target: 'team1' | 'team2'): void {
    if (target === 'team1') {
      this.team1Search.set(team.name);
      this.team1Logo.set(team.logo);
      this.showTeam1List.set(false);
    } else {
      this.team2Search.set(team.name);
      this.team2Logo.set(team.logo);
      this.showTeam2List.set(false);
    }
  }

  protected selectLeague(league: ArenaLeague): void {
    this.applyLeague(league.id, league.name);
    this.showLeagueList.set(false);
    // Picking a different league invalidates the previously chosen clubs
    // since the dropdowns are now filtered to the new league.
    this.team1Search.set('');
    this.team2Search.set('');
    this.team1Logo.set('');
    this.team2Logo.set('');
  }

  protected selectDivision(division: string): void {
    this.divisionSearch.set(division);
    this.showDivisionList.set(false);
  }

  protected selectTimezone(timezone: string): void {
    this.timezoneSearch.set(timezone);
    this.showTimezoneList.set(false);
  }

  protected selectTournament(t: TournamentSummary): void {
    this.tournamentSearch.set(t.name);
    this.showTournamentList.set(false);
    this.tournament.loadTournament(t.id);
  }

  // Automatic logo update if name matches exactly
  private readonly logoSync = effect(() => {
    const t1 = this.team1Search().toLowerCase();
    const t2 = this.team2Search().toLowerCase();

    const clubs = this.clubs();

    const team1Match = clubs.find((club) => club.name.toLowerCase() === t1);
    if (team1Match) this.team1Logo.set(team1Match.logo);

    const team2Match = clubs.find((club) => club.name.toLowerCase() === t2);
    if (team2Match) this.team2Logo.set(team2Match.logo);
  });

  protected onLogoUpload(event: Event, target: 'league' | 'division' | 'sponsor' | 'qr' | 'appCover' | 'background'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target?.result as string;
        if (target === 'league') this.leagueLogo.set(url);
        else if (target === 'division') this.divisionLogo.set(url);
        else if (target === 'sponsor') this.sponsorLogo.set(url);
        else if (target === 'qr') this.qrCodeLogo.set(url);
        else if (target === 'appCover') this.appCoverLogo.set(url);
        else if (target === 'background') this.selectedBackground.set(url);
      };
      reader.readAsDataURL(file);
    }
  }

  protected clearFile(target: 'background' | 'sponsor' | 'qr', inputEl: HTMLInputElement): void {
    inputEl.value = '';
    if (target === 'background') {
      this.selectedBackground.set('');
    } else if (target === 'sponsor') {
      this.sponsorLogo.set('');
    } else if (target === 'qr') {
      this.qrCodeLogo.set('');
    }
  }

  protected async exportImage(): Promise<void> {
    const selectedCard = this.cards.find((c) => c.aspectRatio() === this.selectedRatio());
    if (!selectedCard) {
      this.publishError.set('Could not find the preview card to export.');
      return;
    }

    try {
      const element = selectedCard.canvasWrapper.nativeElement;
      const filename = this.activeTab() === 'single'
        ? `ArenaSet_${this.team1Search()}_vs_${this.team2Search()}_${this.selectedRatio().replace(':', '-')}`
        : `ArenaSet_Tournament_${(this.tournamentTitleInput() || this.tournament.tournamentName()).replace(/\s+/g, '_')}_${this.selectedRatio().replace(':', '-')}`;
      await this.generator.exportAsPng(element, filename);
    } catch (err) {
      this.publishError.set(
        err instanceof Error ? err.message : 'Image export failed.',
      );
    }
  }

  /**
   * Publish the currently selected preview card to every connected social
   * platform. Renders the card to a PNG blob via ImageGeneratorService, then
   * fans out through PublishingService. Per-platform results are surfaced in
   * the results panel.
   */
  protected async sendToPublish(): Promise<void> {
    const selectedCard = this.cards.find((c) => c.aspectRatio() === this.selectedRatio());
    if (!selectedCard) {
      this.publishError.set('Could not find the selected preview card.');
      return;
    }
    this.publishError.set(null);
    try {
      const blob = await this.generator.generateBlob(
        selectedCard.canvasWrapper.nativeElement,
      );
      this.drafts.saveDraft({
        imageBlob: blob,
        caption: this.buildCaption(),
        hashtags: [],
        altText: this.eventName(),
        source: 'arena-set',
      });
      this.isSubmitting = true;
      void this.router.navigateByUrl('/publishing');
    } catch (err) {
      this.isSubmitting = false;
      this.publishError.set(
        err instanceof Error ? err.message : 'Could not generate the post image.',
      );
    }
  }

  protected async publishToConnected(): Promise<void> {
    if (this.publishing$()) {
      return;
    }

    const targets = this.publishing.listConnectedPlatforms();
    if (targets.length === 0) {
      this.publishError.set(
        'No connected accounts. Open Publishing to connect a platform first.',
      );
      this.publishResults.set([]);
      return;
    }

    const selectedCard = this.cards.find((c) => c.aspectRatio() === this.selectedRatio());
    if (!selectedCard) {
      this.publishError.set('Could not find the selected preview card.');
      return;
    }

    this.publishing$.set(true);
    this.publishError.set(null);
    this.publishResults.set([]);

    try {
      const blob = await this.generator.generateBlob(
        selectedCard.canvasWrapper.nativeElement,
      );
      const post: PublishablePost = {
        imageBlob: blob,
        caption: this.buildCaption(),
        hashtags: [],
        altText: this.eventName(),
      };
      const results = await firstValueFrom(
        this.publishing.publishToPlatforms$(post, targets),
      );
      this.publishResults.set(results);
    } catch (err) {
      this.publishError.set(
        err instanceof Error ? err.message : 'Publish failed before reaching any platform.',
      );
    } finally {
      this.publishing$.set(false);
    }
  }

  protected platformLabel(platform: SocialPlatform): string {
    return PLATFORM_LABEL[platform];
  }

  private buildCaption(): string {
    if (this.activeTab() === 'single') {
      const formattedDate = this.date() ? this.date().split('-').reverse().join('.') : '';
      const parts = [
        this.eventName(),
        `${this.team1Search() || 'Team 1'} vs ${this.team2Search() || 'Team 2'}`,
        `${formattedDate} ${this.time()}`.trim(),
        this.bodyText(),
      ].filter((p) => p.length > 0);
      return parts.join('\n');
    } else {
      const parts = [
        this.tournamentTitleInput() || this.tournament.tournamentName(),
        this.tournamentLayout() === 'overview' ? 'Tournament Overview' :
        this.tournamentLayout() === 'standings' ? 'Tournament Standings' : 'Tournament Bracket',
        `Format: ${this.tournament.format() === 'group_knockout' ? 'Groups + Knockout' : 'Knockout Only'}`,
      ].filter((p) => p.length > 0);
      return parts.join('\n');
    }
  }

  // --- Deactivation Guard ---
  protected readonly isDirty = computed(() => {
    if (this.activeTab() === 'single') {
      return this.eventName() !== ARENA_MOCK_DATA.defaultMatch.eventName ||
             this.date() !== '2026-05-15' ||
             this.time() !== ARENA_MOCK_DATA.defaultMatch.time ||
             this.timezoneSearch() !== ARENA_MOCK_DATA.defaultMatch.timezone ||
             this.bodyText() !== ARENA_MOCK_DATA.defaultMatch.bodyText ||
             this.team1Search() !== '' ||
             this.team2Search() !== '' ||
             this.leagueSearch() !== (this.leagues().length > 0 ? this.leagues()[0].name : '') ||
             this.divisionSearch() !== 'Division 1' ||
             this.headerLeft() !== 'MATCHDAY' ||
             this.headerRight() !== 'LIVE' ||
             this.sponsorName() !== 'Buzzer Fan' ||
             this.heading() !== 'Scan to join' ||
             this.selectedBackground() !== ARENA_MOCK_DATA.backgrounds[0].value;
    } else {
      return this.tournamentTitleInput() !== '' ||
             this.tournamentLayout() !== 'overview' ||
             this.selectedBackground() !== ARENA_MOCK_DATA.backgrounds[0].value ||
             this.headerLeft() !== 'MATCHDAY' ||
             this.headerRight() !== 'LIVE' ||
             this.sponsorName() !== 'Buzzer Fan' ||
             this.heading() !== 'Scan to join';
    }
  });

  protected readonly showExitWarning = signal(false);
  private exitSubject?: Subject<boolean>;

  protected readonly exitDialogData: ConfirmDialogData = {
    title: this.i18n.translate('arenaSet.unsavedTitle'),
    body: this.i18n.translate('arenaSet.unsavedBody'),
    confirmLabel: this.i18n.translate('common.confirm'),
    cancelLabel: this.i18n.translate('common.cancel'),
    danger: false,
    swapButtons: false,
    confirmGhost: false,
    cancelPrimary: false
  };

  canDeactivate(): boolean | Observable<boolean> {
    if (this.isSubmitting || !this.isDirty()) {
      return true;
    }
    this.showExitWarning.set(true);
    this.exitSubject = new Subject<boolean>();
    return this.exitSubject.asObservable();
  }

  protected onConfirmExit(): void {
    this.showExitWarning.set(false);
    this.exitSubject?.next(true);
    this.exitSubject?.complete();
  }

  protected onCancelExit(): void {
    this.showExitWarning.set(false);
    this.exitSubject?.next(false);
    this.exitSubject?.complete();
  }
}
