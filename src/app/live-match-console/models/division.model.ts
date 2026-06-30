import { Club } from './club.model';

export interface Division {
  readonly id: string;
  readonly leagueId: string;
  readonly name: string;
  readonly region: string;
  readonly clubs: readonly Club[];
}
