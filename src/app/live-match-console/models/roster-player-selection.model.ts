import { MatchSide } from './match-side.type';

export interface RosterPlayerSelection {
  readonly side: MatchSide;
  readonly playerId: string;
}
