import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';

import { SportsApi } from '../../../sports/services/sports-api.service';
import { GoverningBody, Organisation, Sport } from '../../../sports/models/sport.model';

/**
 * Minimal Arena Set view of a club. Today this projects the Buzzer
 * Intelligence Sport Management tree (`SportsApi`) onto Arena Set's
 * flatter "league + club" model so the form picks from the canonical
 * roster. Swap the Observable bodies for HTTP calls when /api/sports
 * lands; consumers depend on this service shape only.
 */
export interface ArenaClub {
  readonly id: string;
  readonly name: string;
  readonly logo: string;
}

export interface ArenaLeague {
  readonly id: string;
  readonly name: string;
}

const FOOTBALL_SPORT_ID = 'sport-football';

@Injectable({ providedIn: 'root' })
export class ClubsApi {
  private readonly sportsApi = inject(SportsApi);

  listLeagues$(): Observable<readonly ArenaLeague[]> {
    return of(this.collectLeagues());
  }

  listClubs$(): Observable<readonly ArenaClub[]> {
    const all: ArenaClub[] = [];
    for (const org of this.collectOrgs()) {
      for (const participant of org.participants) {
        all.push(toArenaClub(participant));
      }
    }
    return of(all);
  }

  listClubsByLeague$(leagueId: string): Observable<readonly ArenaClub[]> {
    const org = this.collectOrgs().find((o) => o.id === leagueId);
    return of(org ? org.participants.map(toArenaClub) : []);
  }

  private football(): Sport | null {
    return this.sportsApi.sports().find((s) => s.id === FOOTBALL_SPORT_ID) ?? null;
  }

  private collectOrgs(): readonly Organisation[] {
    const football = this.football();
    if (!football) return [];
    const out: Organisation[] = [];
    for (const body of football.governingBodies as readonly GoverningBody[]) {
      out.push(...body.organisations);
    }
    return out;
  }

  private collectLeagues(): readonly ArenaLeague[] {
    return this.collectOrgs().map((org) => ({ id: org.id, name: org.name }));
  }
}

function toArenaClub(participant: { id: string; name: string; badge: string | null }): ArenaClub {
  return {
    id: participant.id,
    name: participant.name,
    logo: participant.badge ?? '',
  };
}
