import { Injectable, computed, inject, signal } from '@angular/core';
import { EMPTY, Observable, forkJoin, finalize, tap } from 'rxjs';

import { TournamentApiService } from './tournament-api.service';
import {
  ApiClub,
  CreateTournamentRequest,
  TournamentClubUi,
  TournamentDetail,
  TournamentEventType as ApiTournamentEventType,
  TournamentLeadersResponse,
  TournamentMatch,
  TournamentScheduleRequest,
  TournamentStandingsGroup,
} from './tournament-api.models';

export type TournamentFormat = 'group_knockout' | 'knockout';
export type TournamentEventType = ApiTournamentEventType;
export type TournamentBracketRound =
  | 'group'
  | 'round_of_32'
  | 'round_of_16'
  | 'quarter_final'
  | 'semi_final'
  | 'third_place'
  | 'final'
  | 'bye';

export interface MatchResultSummary {
  readonly matchId: string;
  readonly homeClubId: string;
  readonly awayClubId: string;
  readonly homeScore: number;
  readonly awayScore: number;
  readonly eventCount: number;
}

export interface TournamentStandingRow {
  readonly clubId: string;
  readonly played: number;
  readonly won: number;
  readonly drawn: number;
  readonly lost: number;
  readonly goalDifference: number;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
  readonly points: number;
}

export interface TournamentGroup {
  readonly groupId?: string;
  readonly name: string;
  readonly subtitle: string;
  readonly standings: readonly TournamentStandingRow[];
}

export interface TournamentBracketMatch {
  readonly id?: string;
  readonly round: TournamentBracketRound;
  readonly label: string;
  readonly homeClubId: string | null;
  readonly awayClubId: string | null;
  readonly homeScore: number | null;
  readonly awayScore: number | null;
  readonly winnerClubId: string | null;
  readonly isBye?: boolean;
}

export interface TournamentLeader {
  readonly category: 'best striker' | 'best goalkeeper' | 'best assists';
  readonly player: string;
  readonly clubId: string;
  readonly value: string;
  readonly note: string;
}

interface PreviewItem {
  readonly id: string;
  readonly kind: TournamentEventType;
  readonly minute: string;
  readonly title: string;
  readonly detail: string;
}

interface MatchOption {
  readonly id: string;
  readonly label: string;
  readonly homeClubId: string | null;
  readonly awayClubId: string | null;
  readonly homeClubName: string | null;
  readonly awayClubName: string | null;
  readonly stage: string;
  readonly status: string;
}

const CLUB_ENRICHMENT: Record<
  string,
  {
    readonly league: string;
    readonly city: string;
    readonly accent: string;
  }
> = {
  'Chelsea FC': { league: 'Premier League', city: 'London', accent: '#034694' },
  'Liverpool FC': { league: 'Premier League', city: 'Liverpool', accent: '#c8102e' },
  'Manchester City': { league: 'Premier League', city: 'Manchester', accent: '#6cabdd' },
  'Arsenal FC': { league: 'Premier League', city: 'London', accent: '#d00027' },
  'Tottenham Hotspur': { league: 'Premier League', city: 'London', accent: '#132257' },
  'Manchester United': { league: 'Premier League', city: 'Manchester', accent: '#da291c' },
  'Leicester City': { league: 'Championship', city: 'Leicester', accent: '#003090' },
  'Newcastle United': { league: 'Premier League', city: 'Newcastle', accent: '#f0f0f0' },
};

const nextId = (() => {
  let seed = 0;
  return (prefix: string): string => {
    seed += 1;
    return `${prefix}-${seed}`;
  };
})();

@Injectable({ providedIn: 'root' })
export class TournamentService {
  private readonly api = inject(TournamentApiService);

  private readonly clubsState = signal<readonly TournamentClubUi[]>([]);
  private readonly detailState = signal<TournamentDetail | null>(null);
  private readonly standingsState = signal<readonly TournamentStandingsGroup[]>([]);
  private readonly matchesState = signal<readonly TournamentMatch[]>([]);
  private readonly leadersState = signal<TournamentLeadersResponse | null>(null);
  private readonly currentMatchIdState = signal<string | null>(null);

  readonly clubs = this.clubsState.asReadonly();
  readonly currentTournament = computed(() => this.detailState());
  readonly currentTournamentId = computed(() => this.detailState()?.id ?? null);
  readonly currentTournamentName = computed(() => this.detailState()?.name ?? 'Tournament');
  readonly allMatches = this.matchesState.asReadonly();
  readonly groups = computed<readonly TournamentGroup[]>(() =>
    this.standingsState().map((group) => ({
      groupId: group.groupId,
      name: group.groupName,
      subtitle: group.groupName,
      standings: group.standings.map((row) => ({
        clubId: row.teamId,
        played: row.played,
        won: row.won,
        drawn: row.drawn,
        lost: row.lost,
        goalDifference: row.goalDifference,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        points: row.points,
      })),
    })),
  );
  readonly matches = computed<readonly TournamentBracketMatch[]>(() =>
    this.matchesState()
      .filter((match) => match.stage !== 'group')
      .map((match) => ({
        id: match.id,
        round: match.stage,
        label: this.matchLabel(match),
        homeClubId: match.homeTeamId,
        awayClubId: match.awayTeamId,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
        winnerClubId: match.winnerTeamId,
        isBye: match.awayTeamId === null,
      })),
  );
  readonly leaders = computed<readonly TournamentLeader[]>(() => {
    const response = this.leadersState();
    if (!response) {
      return [];
    }

    const entries: TournamentLeader[] = [];
    const topScorer = response.topScorers[0];
    if (topScorer) {
      entries.push({
        category: 'best striker',
        player: topScorer.playerName,
        clubId: topScorer.teamId,
        value: `${topScorer.count} goals`,
        note: topScorer.teamName,
      });
    }

    const topGoalkeeper = response.topSaves[0];
    if (topGoalkeeper) {
      entries.push({
        category: 'best goalkeeper',
        player: topGoalkeeper.playerName,
        clubId: topGoalkeeper.teamId,
        value: `${topGoalkeeper.count} saves`,
        note: topGoalkeeper.teamName,
      });
    }

    const topAssist = response.topAssists[0];
    if (topAssist) {
      entries.push({
        category: 'best assists',
        player: topAssist.playerName,
        clubId: topAssist.teamId,
        value: `${topAssist.count} assists`,
        note: topAssist.teamName,
      });
    }

    return entries;
  });

  readonly tournamentName = signal('');
  readonly format = signal<TournamentFormat>('group_knockout');
  readonly numGroups = signal(2);
  readonly advancePerGroup = signal(1);
  readonly nameTouched = signal(false);
  readonly attemptedSubmit = signal(false);
  readonly isCreating = signal(false);
  readonly isLoadingClubs = signal(false);
  readonly isLoadingGroups = signal(false);
  readonly isLoadingBracket = signal(false);
  readonly isLoadingLeaders = signal(false);
  readonly isSavingResult = signal(false);
  readonly statusMessage = signal<string | null>(null);

  readonly eventTypeLabelMap: Record<TournamentEventType, string> = {
    goal: 'Goal',
    card: 'Card',
    save: 'Save',
  };
  readonly roundLabelMap: Record<TournamentBracketRound, string> = {
    group: 'Group stage',
    round_of_32: 'Round of 32',
    round_of_16: 'Round of 16',
    quarter_final: 'Quarter-final',
    semi_final: 'Semi-final',
    third_place: 'Third place',
    final: 'Final',
    bye: 'Bye',
  };

  constructor() {
    this.initClubs();
    this.initTournamentIndex();
  }

  readonly selectedClubs = computed(() => this.clubs().filter((club) => club.selected));
  readonly matchClubOptions = computed(() => {
    const selected = this.selectedClubs();
    return selected.length >= 2 ? selected : this.clubs();
  });
  readonly selectedLeagues = computed(() => new Set(this.selectedClubs().map((club) => club.league)).size);
  readonly totalClubs = computed(() => this.clubs().length);
  readonly formatLabel = computed(() => (this.format() === 'group_knockout' ? 'Groups +\nknockout' : 'Knockout only'));
  readonly nameError = computed(() => {
    if (!this.nameTouched() && !this.attemptedSubmit()) {
      return null;
    }

    const name = this.tournamentName().trim();
    if (name.length === 0) {
      return 'Tournament name is required.';
    }

    if (name.length < 3) {
      return 'Tournament name must be at least 3 characters.';
    }

    return null;
  });
  readonly clubError = computed(() =>
    this.attemptedSubmit() && this.selectedClubs().length === 0 ? 'Select at least one club.' : null,
  );
  readonly formatError = computed(() => (this.attemptedSubmit() ? this.groupConfigError() : null));
  readonly selectionSummary = computed(() => {
    const count = this.selectedClubs().length;
    if (count === 0) {
      return 'No clubs selected yet.';
    }

    return `${count} club${count === 1 ? '' : 's'} selected.`;
  });
  readonly submitLabel = computed(() => (this.isCreating() ? 'Creating...' : 'Create tournament'));
  readonly canSubmit = computed(() => {
    const hasName = this.tournamentName().trim().length >= 3;
    const hasClubs = this.selectedClubs().length > 0;
    const formatOk = this.groupConfigError() === null;
    return hasName && hasClubs && formatOk && !this.isCreating();
  });

  readonly totalGroupClubs = computed(() => this.groups().reduce((sum, group) => sum + group.standings.length, 0));
  readonly topPoints = computed(() => {
    const points = this.groups().flatMap((group) => group.standings.map((row) => row.points));
    return points.length > 0 ? Math.max(...points) : 0;
  });
  readonly totalPoints = computed(() =>
    this.groups().reduce(
      (sum, group) => sum + group.standings.reduce((groupTotal, row) => groupTotal + row.points, 0),
      0,
    ),
  );
  readonly hasGroups = computed(() => this.groups().length > 0);

  readonly roundOrder = ['round_of_32', 'round_of_16', 'quarter_final', 'semi_final', 'third_place', 'final', 'bye'] as const;
  readonly rounds = computed(() => new Set(this.matches().map((match) => match.round)).size);
  readonly groupedRounds = computed(() =>
    this.roundOrder
      .map((round) => ({
        round,
        matches: this.matches().filter((match) => match.round === round),
      }))
      .filter((round) => round.matches.length > 0),
  );
  readonly topWinner = computed(() => {
    const finalMatch = this.matches().find((match) => match.round === 'final');
    return finalMatch ? this.resolveClubName(finalMatch.winnerClubId) : 'TBD';
  });
  readonly hasMatches = computed(() => this.matches().length > 0);

  readonly hasLeaders = computed(() => this.leaders().length > 0);
  readonly topLeaders = computed(() => this.leaders().slice(0, 3));
  readonly topPlayer = computed(() => this.leaders()[0]?.player ?? 'TBD');
  readonly isLeadersEmpty = computed(() => this.leaders().length === 0);

  readonly goalCount = computed(() => this.goals().length);
  readonly cardCount = computed(() => this.cards().length);
  readonly saveCount = computed(() => this.saves().length);
  readonly eventCount = computed(() => this.goalCount() + this.cardCount() + this.saveCount());

  private readonly goalsState = signal<readonly { id: string; order: number; minute: string; scorer: string; assist: string; clubId: string }[]>([]);
  private readonly cardsState = signal<readonly { id: string; order: number; minute: string; player: string; clubId: string; cardType: 'yellow' | 'red' }[]>([]);
  private readonly savesState = signal<readonly { id: string; order: number; minute: string; keeper: string; clubId: string; detail: string }[]>([]);

  readonly goals = this.goalsState.asReadonly();
  readonly cards = this.cardsState.asReadonly();
  readonly saves = this.savesState.asReadonly();

  readonly homeClubId = signal('');
  readonly awayClubId = signal('');
  readonly homeScore = signal(0);
  readonly awayScore = signal(0);
  readonly selectedMatchId = computed(() => this.resolveSelectedMatchId());
  readonly scoreLine = computed(() => {
    const value = `${this.resolveClubName(this.homeClubId())} ${this.homeScore()} - ${this.awayScore()} ${this.resolveClubName(this.awayClubId())}`;
    return value.trim();
  });
  readonly canSaveResult = computed(() => {
    const home = this.homeClubId().trim();
    const away = this.awayClubId().trim();
    return home.length > 0 && away.length > 0 && home !== away && !this.isSavingResult() && this.selectedMatchId() !== null;
  });
  readonly saveLabel = computed(() => (this.isSavingResult() ? 'Saving...' : 'Save result'));
  readonly previewFeed = computed<readonly PreviewItem[]>(() =>
    [...this.goals(), ...this.cards(), ...this.saves()]
      .sort((a, b) => b.order - a.order)
      .slice(0, 6)
      .map((entry) => {
        if ('scorer' in entry) {
          return {
            id: entry.id,
            kind: 'goal',
            minute: entry.minute,
            title: `${entry.scorer} scored`,
            detail: `Assist: ${entry.assist.trim() || 'Not recorded'} · ${this.resolveClubName(entry.clubId)}`,
          };
        }

        if ('cardType' in entry) {
          return {
            id: entry.id,
            kind: 'card',
            minute: entry.minute,
            title: `${entry.player} received a ${entry.cardType} card`,
            detail: this.resolveClubName(entry.clubId),
          };
        }

        return {
          id: entry.id,
          kind: 'save',
          minute: entry.minute,
          title: `${entry.keeper} made a save`,
          detail: `${this.resolveClubName(entry.clubId)} · ${entry.detail}`,
        };
      }),
  );

  loadTournament(tournamentId: string): void {
    this.isLoadingGroups.set(true);
    this.isLoadingBracket.set(true);
    this.isLoadingLeaders.set(true);
    forkJoin([
      this.api.getTournament$(tournamentId),
      this.api.getStandings$(tournamentId),
      this.api.getMatches$(tournamentId),
      this.api.getLeaders$(tournamentId),
    ]).subscribe({
      next: ([detail, standings, matches, leaders]) => {
        this.currentTournamentLoaded(detail);
        this.standingsState.set(standings);
        this.matchesState.set(matches);
        this.leadersState.set(leaders);
        this.currentMatchIdState.set(this.resolveSelectedMatchId());
        this.isLoadingGroups.set(false);
        this.isLoadingBracket.set(false);
        this.isLoadingLeaders.set(false);
      },
      error: () => {
        this.isLoadingGroups.set(false);
        this.isLoadingBracket.set(false);
        this.isLoadingLeaders.set(false);
      },
    });
  }

  setTournamentName(value: string): void {
    this.tournamentName.set(value);
  }

  markNameTouched(): void {
    this.nameTouched.set(true);
  }

  markAttemptedSubmit(): void {
    this.attemptedSubmit.set(true);
  }

  selectFormat(format: TournamentFormat): void {
    this.format.set(format);
  }

  setNumGroups(value: number): void {
    this.numGroups.set(Number.isFinite(value) ? Math.floor(value) : 0);
  }

  setAdvancePerGroup(value: number): void {
    this.advancePerGroup.set(Number.isFinite(value) ? Math.floor(value) : 0);
  }

  toggleClub(id: string): void {
    this.clubsState.update((clubs) =>
      clubs.map((club) => (club.id === id ? { ...club, selected: !club.selected } : club)),
    );
  }

  createTournament(): Observable<TournamentDetail> {
    this.markAttemptedSubmit();
    this.markNameTouched();

    if (!this.canSubmit()) {
      return EMPTY;
    }

    const body: CreateTournamentRequest = {
      name: this.tournamentName().trim(),
      format: this.format(),
      clubIds: this.selectedClubs().map((club) => club.id),
      ...(this.format() === 'group_knockout'
        ? {
            numGroups: this.numGroups(),
            advancePerGroup: this.advancePerGroup(),
          }
        : {}),
    };

    this.isCreating.set(true);
    return this.api.createTournament$(body).pipe(
      tap((detail) => {
        this.currentTournamentLoaded(detail);
        this.loadTournament(detail.id);
      }),
      finalize(() => {
        this.isCreating.set(false);
      }),
    );
  }

  resolveClub(clubId: string | null | undefined): TournamentClubUi | null {
    if (!clubId) {
      return null;
    }

    return this.clubs().find((club) => club.id === clubId) ?? null;
  }

  resolveClubName(clubId: string | null | undefined): string {
    if (!clubId) {
      return 'TBD';
    }

    return this.resolveClub(clubId)?.name ?? clubId;
  }

  getPlayersForClub(clubId: string): readonly string[] {
    void clubId;
    return [];
  }

  setHomeClubId(value: string): void {
    this.homeClubId.set(value);
  }

  setAwayClubId(value: string): void {
    this.awayClubId.set(value);
  }

  setHomeScore(value: string): void {
    this.homeScore.set(this.parseScore(value));
  }

  setAwayScore(value: string): void {
    this.awayScore.set(this.parseScore(value));
  }

  addGoal(): void {
    this.goalsState.update((entries) => [
      ...entries,
      {
        id: nextId('goal'),
        order: entries.length + 1,
        minute: '',
        scorer: '',
        assist: '',
        clubId: this.homeClubId(),
      },
    ]);
  }

  removeGoal(id: string): void {
    this.goalsState.update((entries) => entries.filter((entry) => entry.id !== id));
  }

  updateGoal(id: string, field: 'minute' | 'scorer' | 'assist' | 'club', value: string): void {
    this.goalsState.update((entries) =>
      entries.map((entry) => (entry.id === id ? { ...entry, [field === 'club' ? 'clubId' : field]: value } : entry)),
    );
  }

  addCard(): void {
    this.cardsState.update((entries) => [
      ...entries,
      {
        id: nextId('card'),
        order: entries.length + 1,
        minute: '',
        player: '',
        clubId: this.homeClubId(),
        cardType: 'yellow',
      },
    ]);
  }

  removeCard(id: string): void {
    this.cardsState.update((entries) => entries.filter((entry) => entry.id !== id));
  }

  updateCard(id: string, field: 'minute' | 'player' | 'club' | 'cardType', value: string): void {
    this.cardsState.update((entries) =>
      entries.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              [field === 'club' ? 'clubId' : field]:
                field === 'cardType' ? value.toLowerCase() : value,
            }
          : entry,
      ),
    );
  }

  addSave(): void {
    this.savesState.update((entries) => [
      ...entries,
      {
        id: nextId('save'),
        order: entries.length + 1,
        minute: '',
        keeper: '',
        clubId: this.homeClubId(),
        detail: '',
      },
    ]);
  }

  removeSave(id: string): void {
    this.savesState.update((entries) => entries.filter((entry) => entry.id !== id));
  }

  updateSave(id: string, field: 'minute' | 'keeper' | 'club' | 'detail', value: string): void {
    this.savesState.update((entries) =>
      entries.map((entry) => (entry.id === id ? { ...entry, [field === 'club' ? 'clubId' : field]: value } : entry)),
    );
  }

  saveResult(summary?: MatchResultSummary): void {
    const matchId = summary?.matchId ?? this.selectedMatchId();
    if (!matchId || this.isSavingResult()) {
      return;
    }

    this.statusMessage.set(null);
    this.isSavingResult.set(true);
    this.api.saveMatchResult$(this.resolveCurrentTournamentId(), matchId, {
      homeScore: summary?.homeScore ?? this.homeScore(),
      awayScore: summary?.awayScore ?? this.awayScore(),
    }).subscribe({
      next: () => {
        this.isSavingResult.set(false);
        this.statusMessage.set(
          summary
            ? `Result saved for ${this.resolveClubName(summary.homeClubId)} ${summary.homeScore} - ${summary.awayScore} ${this.resolveClubName(summary.awayClubId)}. ${summary.eventCount} events recorded.`
            : 'Result saved.',
        );
        this.reloadCurrentTournament();
      },
      error: () => {
        this.isSavingResult.set(false);
        this.statusMessage.set('Unable to save result.');
      },
    });
  }

  saveMatchSchedule$(matchId: string, body: TournamentScheduleRequest): Observable<TournamentMatch> {
    return this.api.setMatchSchedule$(this.resolveCurrentTournamentId(), matchId, body);
  }

  clearMatchStatus(): void {
    this.statusMessage.set(null);
  }

  matchOptions(): readonly MatchOption[] {
    return this.matchesState().map((match) => ({
      id: match.id,
      label: this.matchLabel(match),
      homeClubId: match.homeTeamId,
      awayClubId: match.awayTeamId,
      homeClubName: match.homeTeamName,
      awayClubName: match.awayTeamName,
      stage: match.stage,
      status: match.status,
    }));
  }

  selectMatchId(matchId: string): void {
    this.currentMatchIdState.set(matchId);
  }

  private resolveCurrentTournamentId(): string {
    return this.detailState()?.id ?? '';
  }

  private reloadCurrentTournament(): void {
    const id = this.resolveCurrentTournamentId();
    if (id) {
      this.loadTournament(id);
    }
  }

  private resolveSelectedMatchId(): string | null {
    const home = this.homeClubId();
    const away = this.awayClubId();
    if (!home || !away || home === away) {
      return null;
    }

    const exact = this.matchesState().find((match) => match.homeTeamId === home && match.awayTeamId === away);
    if (exact) {
      return exact.id;
    }

    const reverse = this.matchesState().find((match) => match.homeTeamId === away && match.awayTeamId === home);
    return reverse?.id ?? null;
  }

  private currentTournamentLoaded(detail: TournamentDetail): void {
    this.detailState.set(detail);
    const selectedIds = new Set(detail.teams.map((team) => team.teamId));
    this.clubsState.update((clubs) =>
      clubs.map((club) => ({
        ...club,
        selected: selectedIds.size > 0 ? selectedIds.has(club.id) : club.selected,
      })),
    );
  }

  private clearTournamentData(): void {
    this.detailState.set(null);
    this.standingsState.set([]);
    this.matchesState.set([]);
    this.leadersState.set(null);
    this.currentMatchIdState.set(null);
    this.isLoadingGroups.set(false);
    this.isLoadingBracket.set(false);
    this.isLoadingLeaders.set(false);
  }

  private groupConfigError(): string | null {
    if (this.format() !== 'group_knockout') {
      return null;
    }

    const selected = this.selectedClubs().length;
    const numGroups = this.numGroups();
    const advance = this.advancePerGroup();

    if (!Number.isInteger(numGroups) || numGroups < 1) {
      return 'Number of groups must be a positive integer.';
    }

    if (!Number.isInteger(advance) || advance < 1) {
      return 'Advance per group must be a positive integer.';
    }

    if (selected < numGroups * 2) {
      return 'Each group must have at least 2 clubs.';
    }

    const smallestGroupSize = Math.floor(selected / numGroups);
    if (advance >= smallestGroupSize) {
      return 'Advance per group must be fewer than the smallest group size.';
    }

    if (numGroups * advance < 2) {
      return 'The tournament must advance at least 2 clubs.';
    }

    return null;
  }

  private initClubs(): void {
    this.isLoadingClubs.set(true);
    this.api.listClubs$().subscribe({
      next: (clubs) => {
        const selectedIds = new Set(this.detailState()?.teams.map((team) => team.teamId) ?? []);
        this.clubsState.set(clubs.map((club) => this.toClubUi(club, selectedIds.has(club.id))));
        this.isLoadingClubs.set(false);
      },
      error: () => {
        this.clubsState.set([]);
        this.isLoadingClubs.set(false);
      },
    });
  }

  private toClubUi(club: ApiClub, selected = false): TournamentClubUi {
    const enrichment = CLUB_ENRICHMENT[club.name] ?? {
      league: 'Club',
      city: '—',
      accent: club.primaryColor,
    };

    return {
      ...club,
      league: enrichment.league,
      city: enrichment.city,
      selected,
      accent: enrichment.accent,
    };
  }

  private initTournamentIndex(): void {
    this.api.listTournaments$({ page: 1, pageSize: 20 }).subscribe({
      next: (response) => {
        const nextTournament = response.data.find((item) => item.status !== 'draft') ?? response.data[0] ?? null;
        if (!nextTournament) {
          this.clearTournamentData();
          return;
        }

        this.loadTournament(nextTournament.id);
      },
      error: () => this.clearTournamentData(),
    });
  }

  private matchLabel(match: TournamentMatch): string {
    if (match.stage === 'group') {
      return match.groupId ?? 'Group match';
    }

    const home = match.homeTeamName ?? match.homeTeamId ?? 'TBD';
    const away = match.awayTeamName ?? (match.awayTeamId ?? 'TBD');
    return match.awayTeamId ? `${home} vs ${away}` : home;
  }

  private parseScore(value: string): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  }
}
