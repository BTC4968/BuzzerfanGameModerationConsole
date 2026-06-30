import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, shareReplay, catchError, throwError } from 'rxjs';

import { Game } from '../../game-mapper/models/game.model';
import { ORGANISATION_API_BASE_URL } from '../config/api.config';
import { AthleteProfile, UpdateAthleteInput } from '../models/athlete.model';
import { Organisation } from '../models/organisation.model';
import { CreateSquadInput, SquadMember, SquadSort, UpdateSquadInput } from '../models/squad.model';
import { CreateStaffInput, Staff, UpdateStaffInput } from '../models/staff.model';
import { OrgUser } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class OrganisationApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${ORGANISATION_API_BASE_URL}/api`;

  private organisationCache$: Observable<Organisation> | null = null;

  // Organisation (single for now)

  getOrganisation$(): Observable<Organisation> {
    if (!this.organisationCache$) {
      this.organisationCache$ = this.http.get<Organisation>(`${this.base}/organisation`).pipe(
        catchError((err) => {
          this.organisationCache$ = null;
          return throwError(() => err);
        }),
        shareReplay(1)
      );
    }
    return this.organisationCache$;
  }

  clearCache(): void {
    this.organisationCache$ = null;
  }

  // Auth users, for the squad member picker (so a real userId is chosen, not typed).

  listUsers$(): Observable<readonly OrgUser[]> {
    return defer(() => this.http.get<readonly OrgUser[]>(`${this.base}/users`));
  }

  // Squad

  listSquad$(organisationId: string, sort?: SquadSort): Observable<readonly SquadMember[]> {
    return defer(() =>
      this.http.get<readonly SquadMember[]>(`${this.base}/organisations/${organisationId}/squad`, {
        params: this.toParams({ sort }),
      }),
    );
  }

  addSquadMember$(organisationId: string, input: CreateSquadInput): Observable<SquadMember> {
    return defer(() =>
      this.http.post<SquadMember>(`${this.base}/organisations/${organisationId}/squad`, input),
    );
  }

  updateSquadMember$(squadMemberId: string, patch: UpdateSquadInput): Observable<SquadMember> {
    return defer(() => this.http.patch<SquadMember>(`${this.base}/squad/${squadMemberId}`, patch));
  }

  removeSquadMember$(squadMemberId: string): Observable<void> {
    return defer(() => this.http.delete<void>(`${this.base}/squad/${squadMemberId}`));
  }

  // Athlete profile (1:1 with user)

  getAthlete$(userId: string): Observable<AthleteProfile> {
    return defer(() => this.http.get<AthleteProfile>(`${this.base}/athletes/${userId}`));
  }

  updateAthlete$(userId: string, patch: UpdateAthleteInput): Observable<AthleteProfile> {
    return defer(() => this.http.patch<AthleteProfile>(`${this.base}/athletes/${userId}`, patch));
  }

  // Staff (flat list; the frontend groups by category)

  listStaff$(organisationId: string): Observable<readonly Staff[]> {
    return defer(() =>
      this.http.get<readonly Staff[]>(`${this.base}/organisations/${organisationId}/staff`),
    );
  }

  addStaff$(organisationId: string, input: CreateStaffInput): Observable<Staff> {
    return defer(() =>
      this.http.post<Staff>(`${this.base}/organisations/${organisationId}/staff`, input),
    );
  }

  updateStaff$(staffId: string, patch: UpdateStaffInput): Observable<Staff> {
    return defer(() => this.http.patch<Staff>(`${this.base}/staff/${staffId}`, patch));
  }

  removeStaff$(staffId: string): Observable<void> {
    return defer(() => this.http.delete<void>(`${this.base}/staff/${staffId}`));
  }

  // Arenas reuse the games backend; this returns a bare array of Game.

  listArenas$(organisationId: string): Observable<readonly Game[]> {
    return defer(() =>
      this.http.get<readonly Game[]>(`${this.base}/organisations/${organisationId}/arenas`),
    );
  }

  private toParams(query: object): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
