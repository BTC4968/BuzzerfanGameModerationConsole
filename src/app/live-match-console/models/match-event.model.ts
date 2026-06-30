import { MatchSide } from './match-side.type';

export type MatchEventType = 'card' | 'substitution';

export interface MatchEvent {
  readonly id: string;
  readonly type: MatchEventType;
  readonly side: MatchSide;
  readonly minute: number;
  readonly createdAt: string;
  readonly summary: string;
}
