export interface Team {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly code: string;
  readonly crestUrl: string | null;
  readonly primaryColor: string;
  readonly accentColor: string;
}

export interface Player {
  readonly id: string;
  readonly teamId: string;
  readonly squadNumber: number;
  readonly displayName: string;
  readonly position: string;
}

export interface TeamWithPlayers extends Team {
  readonly players: readonly Player[];
}

export interface Lineups {
  readonly home: TeamWithPlayers;
  readonly away: TeamWithPlayers;
}
