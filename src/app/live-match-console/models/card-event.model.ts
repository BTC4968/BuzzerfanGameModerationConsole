import { MatchEvent } from './match-event.model';

export type CardType = 'yellow' | 'red';
export type CardReason = 'direct' | 'second-yellow';

export interface CardEvent extends MatchEvent {
  readonly type: 'card';
  readonly cardType: CardType;
  readonly reason?: CardReason;
  readonly playerId: string;
  readonly playerName: string;
}
