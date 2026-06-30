import { MatchSideState } from './match-side.model';

export type MatchPhase = 'not_started' | 'first_half' | 'halftime' | 'second_half' | 'full_time';
export type MatchStatus = 'not_started' | 'live' | 'halftime' | 'full_time';

export interface MatchState {
  readonly minute: number;
  readonly phase: MatchPhase;
  readonly status: MatchStatus;
  readonly home: MatchSideState;
  readonly away: MatchSideState;
}
