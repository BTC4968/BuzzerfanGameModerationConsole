import { Player } from './player.model';

export interface Club {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly code: string;
  readonly crestText: string;
  readonly crestUrl?: string;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly players: readonly Player[];
}
