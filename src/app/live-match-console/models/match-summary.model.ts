import { Club } from './club.model';

export interface MatchSummaryView {
  readonly leagueName: string;
  readonly leagueCountry: string;
  readonly season: string;
  readonly minute: number;
  readonly matchPhaseLabel: string;
  readonly matchStatusLabel: string;
  readonly homeClub: Club;
  readonly awayClub: Club;
  readonly homeScore: number;
  readonly awayScore: number;
}
