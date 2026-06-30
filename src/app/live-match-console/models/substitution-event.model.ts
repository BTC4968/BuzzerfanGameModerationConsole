import { MatchEvent } from './match-event.model';

export interface SubstitutionEvent extends MatchEvent {
  readonly type: 'substitution';
  readonly playerOutId: string;
  readonly playerOutName: string;
  readonly playerInId: string;
  readonly playerInName: string;
}
