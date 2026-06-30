export type TournamentFormat = 'group_knockout' | 'knockout';
export type TournamentStatus = 'draft' | 'group_stage' | 'knockout' | 'complete';
export type TournamentMatchStage =
  | 'group'
  | 'round_of_32'
  | 'round_of_16'
  | 'quarter_final'
  | 'semi_final'
  | 'final'
  | 'third_place';
export type TournamentMatchStatus = 'scheduled' | 'played';
export type TournamentEventType = 'goal' | 'card' | 'save';
export type TournamentCardColour = 'yellow' | 'red';

export interface ApiClub {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly code: string;
  readonly crestUrl: string | null;
  readonly primaryColor: string;
  readonly accentColor: string;
}

export interface TournamentClubUi extends ApiClub {
  readonly league: string;
  readonly city: string;
  readonly selected: boolean;
  readonly accent: string;
}

export interface TournamentSummary {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly format: TournamentFormat;
  readonly status: TournamentStatus;
  readonly numGroups: number | null;
  readonly advancePerGroup: number | null;
  readonly teamCount: number;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TournamentListResponse {
  readonly data: readonly TournamentSummary[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface TournamentGroupSummary {
  readonly id: string;
  readonly name: string;
  readonly ordinal: number;
}

export interface TournamentTeam {
  readonly teamId: string;
  readonly name: string;
  readonly shortName: string;
  readonly code: string;
  readonly crestUrl: string | null;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly groupId: string | null;
  readonly seed: number | null;
}

export interface TournamentDetail extends TournamentSummary {
  readonly groups: readonly TournamentGroupSummary[];
  readonly teams: readonly TournamentTeam[];
}

export interface TournamentStandingRow {
  readonly teamId: string;
  readonly name: string;
  readonly code: string;
  readonly played: number;
  readonly won: number;
  readonly drawn: number;
  readonly lost: number;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
  readonly goalDifference: number;
  readonly points: number;
}

export interface TournamentStandingsGroup {
  readonly groupId: string;
  readonly groupName: string;
  readonly ordinal: number;
  readonly standings: readonly TournamentStandingRow[];
}

export interface TournamentMatch {
  readonly id: string;
  readonly tournamentId: string;
  readonly stage: TournamentMatchStage;
  readonly groupId: string | null;
  readonly round: number;
  readonly bracketSlot: number | null;
  readonly homeTeamId: string | null;
  readonly awayTeamId: string | null;
  readonly homeTeamName: string | null;
  readonly awayTeamName: string | null;
  readonly homeScore: number | null;
  readonly awayScore: number | null;
  readonly winnerTeamId: string | null;
  readonly nextMatchId: string | null;
  readonly status: TournamentMatchStatus;
  readonly scheduledAt: string | null;
  readonly venueId: string | null;
  readonly refereeId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TournamentLeaderEntry {
  readonly playerId: string;
  readonly playerName: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly count: number;
}

export interface TournamentCardLeaderEntry {
  readonly playerId: string;
  readonly playerName: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly yellow: number;
  readonly red: number;
}

export interface TournamentLeadersResponse {
  readonly topScorers: readonly TournamentLeaderEntry[];
  readonly topAssists: readonly TournamentLeaderEntry[];
  readonly topSaves: readonly TournamentLeaderEntry[];
  readonly cards: readonly TournamentCardLeaderEntry[];
}

export interface CreateTournamentRequest {
  readonly name: string;
  readonly format: TournamentFormat;
  readonly clubIds: readonly string[];
  readonly numGroups?: number;
  readonly advancePerGroup?: number;
}

export interface TournamentResultRequest {
  readonly homeScore: number;
  readonly awayScore: number;
}

export interface TournamentScheduleRequest {
  readonly scheduledAt: string | null;
  readonly venueId?: string;
  readonly refereeId?: string;
}

export interface TournamentEventRequest {
  readonly type: TournamentEventType;
  readonly teamId: string;
  readonly playerId: string;
  readonly minute: number;
  readonly cardColour?: TournamentCardColour;
  readonly assistPlayerId?: string;
}

export interface TournamentEvent {
  readonly id: string;
  readonly matchId: string;
  readonly type: TournamentEventType;
  readonly teamId: string;
  readonly teamName: string;
  readonly playerId: string;
  readonly playerDisplayName: string;
  readonly playerSquadNumber: number;
  readonly assistPlayerId: string | null;
  readonly assistPlayerName: string | null;
  readonly minute: number;
  readonly cardColour: TournamentCardColour | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}
