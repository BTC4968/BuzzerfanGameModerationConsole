import { CardEvent } from './card-event.model';
import { Club } from './club.model';
import { Player } from './player.model';
import { SubstitutionEvent } from './substitution-event.model';
import { MatchStats } from './match-stats.model';

export interface MatchSideState {
  readonly club: Club;
  readonly activePlayers: readonly Player[];
  readonly benchPlayers: readonly Player[];
  readonly cards: readonly CardEvent[];
  readonly substitutions: readonly SubstitutionEvent[];
  readonly stats: MatchStats;
}
