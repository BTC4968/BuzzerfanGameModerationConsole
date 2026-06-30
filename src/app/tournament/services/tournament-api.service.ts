import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { defer, Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';
import {
  ApiClub,
  CreateTournamentRequest,
  TournamentDetail,
  TournamentEvent,
  TournamentEventRequest,
  TournamentLeadersResponse,
  TournamentListResponse,
  TournamentMatch,
  TournamentResultRequest,
  TournamentScheduleRequest,
  TournamentStandingsGroup,
} from './tournament-api.models';

interface TournamentQueryParams {
  readonly search?: string;
  readonly status?: string;
  readonly page?: number;
  readonly pageSize?: number;
}

interface TournamentMatchesQueryParams {
  readonly stage?: string;
  readonly groupId?: string;
}

@Injectable({ providedIn: 'root' })
export class TournamentApiService {
  private readonly http = inject(HttpClient);

  listClubs$(): Observable<readonly ApiClub[]> {
    return defer(() => this.http.get<readonly ApiClub[]>(`${SYSTEM_CONFIG_API_BASE_URL}/api/clubs`)).pipe(
      catchError((error: unknown) => throwError(() => this.toError(error))),
    );
  }

  listTournaments$(params: TournamentQueryParams = {}): Observable<TournamentListResponse> {
    const httpParams = this.toParams(params);
    return defer(() =>
      this.http.get<TournamentListResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments`, {
        params: httpParams,
      }),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  getTournament$(id: string): Observable<TournamentDetail> {
    return defer(() => this.http.get<TournamentDetail>(`${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}`)).pipe(
      catchError((error: unknown) => throwError(() => this.toError(error))),
    );
  }

  createTournament$(body: CreateTournamentRequest): Observable<TournamentDetail> {
    return defer(() =>
      this.http.post<TournamentDetail>(`${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments`, body),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  getStandings$(id: string): Observable<readonly TournamentStandingsGroup[]> {
    return defer(() =>
      this.http.get<readonly TournamentStandingsGroup[]>(
        `${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/standings`,
      ),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  getMatches$(id: string, params: TournamentMatchesQueryParams = {}): Observable<readonly TournamentMatch[]> {
    const httpParams = this.toParams(params);
    return defer(() =>
      this.http.get<readonly TournamentMatch[]>(`${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/matches`, {
        params: httpParams,
      }),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  getLeaders$(id: string): Observable<TournamentLeadersResponse> {
    return defer(() =>
      this.http.get<TournamentLeadersResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/leaders`),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  advanceTournament$(id: string): Observable<TournamentDetail> {
    return defer(() =>
      this.http.post<TournamentDetail>(`${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/advance`, {}),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  saveMatchResult$(id: string, matchId: string, body: TournamentResultRequest): Observable<TournamentMatch> {
    return defer(() =>
      this.http.post<TournamentMatch>(
        `${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/matches/${matchId}/result`,
        body,
      ),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  setMatchSchedule$(id: string, matchId: string, body: TournamentScheduleRequest): Observable<TournamentMatch> {
    return defer(() =>
      this.http.put<TournamentMatch>(
        `${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/matches/${matchId}/schedule`,
        body,
      ),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  createMatchEvent$(id: string, matchId: string, body: TournamentEventRequest): Observable<TournamentEvent> {
    return defer(() =>
      this.http.post<TournamentEvent>(
        `${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/matches/${matchId}/events`,
        body,
      ),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  getMatchEvents$(id: string, matchId: string): Observable<readonly TournamentEvent[]> {
    return defer(() =>
      this.http.get<readonly TournamentEvent[]>(
        `${SYSTEM_CONFIG_API_BASE_URL}/api/tournaments/${id}/matches/${matchId}/events`,
      ),
    ).pipe(catchError((error: unknown) => throwError(() => this.toError(error))));
  }

  private toParams(params: TournamentQueryParams | TournamentMatchesQueryParams): HttpParams {
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }
      httpParams = httpParams.set(key, String(value));
    }
    return httpParams;
  }

  private toError(error: unknown): Error {
    if (error instanceof Error) {
      return error;
    }

    if (typeof error === 'object' && error !== null) {
      const shaped = error as { error?: unknown; message?: unknown };
      if (typeof shaped.error === 'string') {
        return new Error(shaped.error);
      }
      if (typeof shaped.message === 'string') {
        return new Error(shaped.message);
      }
      if (typeof shaped.error === 'object' && shaped.error !== null) {
        const nested = shaped.error as { message?: unknown; error?: { message?: unknown } };
        if (typeof nested.message === 'string') {
          return new Error(nested.message);
        }
        if (typeof nested.error?.message === 'string') {
          return new Error(nested.error.message);
        }
      }
    }

    return new Error('Tournament API request failed.');
  }
}
