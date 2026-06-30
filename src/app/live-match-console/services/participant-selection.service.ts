import { Injectable, Signal, computed, inject, signal } from '@angular/core';

import { Member, Organisation, Participant } from '../../sports/models/sport.model';
import { SportsApi } from '../../sports/services/sports-api.service';
import { Club } from '../models/club.model';
import { Division } from '../models/division.model';
import { League } from '../models/league.model';
import { MatchSideState } from '../models/match-side.model';
import { MatchState } from '../models/match-state.model';
import { MatchStats } from '../models/match-stats.model';
import { Player } from '../models/player.model';

export interface MatchSetupView {
  readonly leagues: readonly League[];
  readonly divisions: readonly Division[];
  readonly homeClubs: readonly Club[];
  readonly awayClubs: readonly Club[];
  readonly selectedLeagueId: string;
  readonly selectedDivisionId: string;
  readonly selectedHomeClubId: string;
  readonly selectedAwayClubId: string;
  readonly canInitialize: boolean;
}

const FOOTBALL_SPORT_ID = 'sport-football';
const DEFAULT_PRIMARY = '#1f6feb';
const DEFAULT_ACCENT = '#ffffff';

const emptyStats = (): MatchStats => ({
  goals: 0,
  shotsOnTarget: 0,
  shotsOffTarget: 0,
  freeKicks: 0,
  saves: 0,
  corners: 0,
  fouls: 0,
  possession: 50,
});

const clonePlayers = (players: readonly Player[]): readonly Player[] =>
  players.map((player) => ({ ...player }));

const createSideState = (club: Club): MatchSideState => {
  const players = clonePlayers(club.players);

  return {
    club: {
      ...club,
      players,
    },
    activePlayers: players.filter((player) => player.availability === 'active'),
    benchPlayers: players.filter((player) => player.availability === 'bench'),
    cards: [],
    substitutions: [],
    stats: emptyStats(),
  };
};

function deriveShortName(name: string): string {
  return name
    .replace(/\bFC\b|\bAFC\b|\bCF\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function deriveCode(name: string): string {
  const cleaned = deriveShortName(name);
  const words = cleaned.split(' ').filter((w) => w.length > 0);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[1][1] ?? words[0][1] ?? '')).toUpperCase();
  }
  return cleaned.slice(0, 3).toUpperCase();
}

function memberToPlayer(member: Member): Player {
  const nameParts = member.name.trim().split(/\s+/);
  const firstName = nameParts[0] ?? member.name;
  const lastName = nameParts.slice(1).join(' ') || firstName;

  const availability: Player['availability'] = member.isActive ? 'active' : 'bench';

  return {
    id: member.id,
    squadNumber: member.number,
    firstName,
    lastName,
    displayName: member.name,
    position: member.role,
    availability,
    disciplineStatus: 'active',
    yellowCards: 0,
  };
}

function participantToClub(participant: Participant): Club {
  const shortName = deriveShortName(participant.name);
  return {
    id: participant.id,
    name: participant.name,
    shortName,
    code: deriveCode(participant.name),
    crestText: shortName.slice(0, 2).toUpperCase(),
    crestUrl: participant.badge ?? undefined,
    primaryColor: DEFAULT_PRIMARY,
    accentColor: DEFAULT_ACCENT,
    players: participant.members.map(memberToPlayer),
  };
}

function organisationToLeague(org: Organisation): League {
  const clubs = org.participants.map(participantToClub);
  const division: Division = {
    id: `${org.id}-top-flight`,
    leagueId: org.id,
    name: 'Top Flight',
    region: org.name,
    clubs,
  };

  return {
    id: org.id,
    name: org.name,
    country: '',
    season: new Date().getFullYear().toString(),
    divisions: [division],
  };
}

function pickDefaultClubs(clubs: readonly Club[]): { home: string; away: string } {
  const stocked = clubs.filter((c) => c.players.length > 0);
  const home = stocked[0]?.id ?? clubs[0]?.id ?? '';
  const away = stocked.find((c) => c.id !== home)?.id ?? clubs.find((c) => c.id !== home)?.id ?? home;
  return { home, away };
}

@Injectable({ providedIn: 'root' })
export class ParticipantSelectionService {
  private readonly sportsApi = inject(SportsApi);

  /**
   * Buzzer Intelligence's `SportsApi` is the single source of truth for the
   * sport tree. This service projects Football's organisations into the
   * Live Match Console's `League / Division / Club / Player` shape so the
   * setup screen stays compatible. Only organisations that have at least
   * one participant are surfaced.
   */
  private readonly liveLeaguesSignal: Signal<readonly League[]> = computed(() => {
    const football = this.sportsApi.sports().find((s) => s.id === FOOTBALL_SPORT_ID);
    if (!football) return [];
    const out: League[] = [];
    for (const body of football.governingBodies) {
      for (const org of body.organisations) {
        if (org.participants.length === 0) continue;
        out.push(organisationToLeague(org));
      }
    }
    return out;
  });

  private readonly selectedLeagueId = signal('');
  private readonly selectedDivisionId = signal('');
  private readonly selectedHomeClubId = signal('');
  private readonly selectedAwayClubId = signal('');

  constructor() {
    const initialLeagues = this.liveLeaguesSignal();
    const firstLeague = initialLeagues[0];
    const firstDivision = firstLeague?.divisions[0];
    const defaults = pickDefaultClubs(firstDivision?.clubs ?? []);

    this.selectedLeagueId.set(firstLeague?.id ?? '');
    this.selectedDivisionId.set(firstDivision?.id ?? '');
    this.selectedHomeClubId.set(defaults.home);
    this.selectedAwayClubId.set(defaults.away);
  }

  readonly leagues = computed(() => this.liveLeaguesSignal());

  readonly selectedLeague = computed(
    () => this.leagues().find((league) => league.id === this.selectedLeagueId()) ?? this.leagues()[0],
  );
  readonly divisions = computed(() => this.selectedLeague()?.divisions ?? []);
  readonly selectedDivision = computed(
    () =>
      this.divisions().find((division) => division.id === this.selectedDivisionId()) ??
      this.divisions()[0],
  );
  readonly clubs = computed(() => this.selectedDivision()?.clubs ?? []);
  readonly homeClubs = computed(() => this.clubs());
  readonly awayClubs = computed(() =>
    this.clubs().filter((club) => club.id !== this.selectedHomeClubId()),
  );
  readonly selectedHomeClub = computed(
    () => this.clubs().find((club) => club.id === this.selectedHomeClubId()) ?? this.clubs()[0],
  );
  readonly selectedAwayClub = computed(() => {
    const awayClub = this.clubs().find((club) => club.id === this.selectedAwayClubId());
    if (awayClub && awayClub.id !== this.selectedHomeClubId()) {
      return awayClub;
    }
    return this.awayClubs()[0];
  });

  readonly setupView = computed<MatchSetupView>(() => ({
    leagues: this.leagues(),
    divisions: this.divisions(),
    homeClubs: this.homeClubs(),
    awayClubs: this.awayClubs(),
    selectedLeagueId: this.selectedLeagueId(),
    selectedDivisionId: this.selectedDivisionId(),
    selectedHomeClubId: this.selectedHomeClub()?.id ?? '',
    selectedAwayClubId: this.selectedAwayClub()?.id ?? '',
    canInitialize:
      !!this.selectedLeague() &&
      !!this.selectedDivision() &&
      !!this.selectedHomeClub() &&
      !!this.selectedAwayClub(),
  }));

  setLeague(leagueId: string): void {
    this.selectedLeagueId.set(leagueId);

    const nextDivision = this.leagues()
      .find((league) => league.id === leagueId)
      ?.divisions[0];

    this.selectedDivisionId.set(nextDivision?.id ?? '');
    this.syncClubSelections(nextDivision?.clubs ?? []);
  }

  setDivision(divisionId: string): void {
    this.selectedDivisionId.set(divisionId);
    const nextDivision = this.divisions().find((division) => division.id === divisionId);
    this.syncClubSelections(nextDivision?.clubs ?? []);
  }

  setHomeClub(clubId: string): void {
    this.selectedHomeClubId.set(clubId);

    if (this.selectedAwayClubId() === clubId) {
      this.selectedAwayClubId.set(
        this.clubs().find((club) => club.id !== clubId)?.id ?? '',
      );
    }
  }

  setAwayClub(clubId: string): void {
    if (clubId === this.selectedHomeClubId()) {
      return;
    }
    this.selectedAwayClubId.set(clubId);
  }

  createMatchState(): MatchState {
    const homeClub = this.selectedHomeClub();
    const awayClub = this.selectedAwayClub();

    if (!homeClub || !awayClub) {
      throw new Error('Match setup is incomplete.');
    }

    return {
      minute: 0,
      phase: 'not_started',
      status: 'not_started',
      home: createSideState(homeClub),
      away: createSideState(awayClub),
    };
  }

  private syncClubSelections(clubs: readonly Club[]): void {
    const defaults = pickDefaultClubs(clubs);
    this.selectedHomeClubId.set(defaults.home);
    this.selectedAwayClubId.set(defaults.away);
  }
}
