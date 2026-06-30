import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { GAME_MAPPER_API_BASE_URL } from '../config/api.config';
import { Clip, CreateClipInput, UpdateClipInput } from '../models/clip.model';
import {
  CreateGameInput,
  Game,
  GamesQuery,
  PaginatedGames,
  UpdateGameInput,
} from '../models/game.model';
import {
  CreateEventInput,
  EventFilters,
  MappedEvent,
  UpdateEventInput,
} from '../models/mapped-event.model';
import { Lineups } from '../models/team.model';

@Injectable({ providedIn: 'root' })
export class GameMapperApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${GAME_MAPPER_API_BASE_URL}/api`;

  // Games

  listGames$(query: GamesQuery = {}): Observable<PaginatedGames> {
    return defer(() =>
      this.http.get<PaginatedGames>(`${this.base}/games`, { params: this.toParams(query) }),
    );
  }

  getGame$(id: string): Observable<Game> {
    return defer(() => this.http.get<Game>(`${this.base}/games/${id}`));
  }

  createGame$(input: CreateGameInput): Observable<Game> {
    return defer(() => this.http.post<Game>(`${this.base}/games`, input));
  }

  updateGame$(id: string, patch: UpdateGameInput): Observable<Game> {
    return defer(() => this.http.patch<Game>(`${this.base}/games/${id}`, patch));
  }

  removeGame$(id: string): Observable<void> {
    return defer(() => this.http.delete<void>(`${this.base}/games/${id}`));
  }

  getLineups$(gameId: string): Observable<Lineups> {
    return defer(() => this.http.get<Lineups>(`${this.base}/games/${gameId}/lineups`));
  }

  // Events (Activity Log)

  listEvents$(gameId: string, filters: EventFilters = {}): Observable<readonly MappedEvent[]> {
    return defer(() =>
      this.http.get<readonly MappedEvent[]>(`${this.base}/games/${gameId}/events`, {
        params: this.toParams(filters),
      }),
    );
  }

  createEvent$(gameId: string, input: CreateEventInput): Observable<MappedEvent> {
    return defer(() =>
      this.http.post<MappedEvent>(`${this.base}/games/${gameId}/events`, input),
    );
  }

  updateEvent$(eventId: string, patch: UpdateEventInput): Observable<MappedEvent> {
    return defer(() => this.http.patch<MappedEvent>(`${this.base}/events/${eventId}`, patch));
  }

  removeEvent$(eventId: string): Observable<void> {
    return defer(() => this.http.delete<void>(`${this.base}/events/${eventId}`));
  }

  // CSV export returns a text/csv attachment, not JSON. The auth interceptor
  // attaches the bearer token, so fetch it as a blob and let the caller save it.
  exportEvents$(gameId: string, filters: EventFilters = {}): Observable<Blob> {
    return defer(() =>
      this.http.get(`${this.base}/games/${gameId}/events/export`, {
        params: this.toParams(filters),
        responseType: 'blob',
      }),
    );
  }

  // Clips

  listClips$(gameId: string): Observable<readonly Clip[]> {
    return defer(() => this.http.get<readonly Clip[]>(`${this.base}/games/${gameId}/clips`));
  }

  createClip$(gameId: string, input: CreateClipInput): Observable<Clip> {
    return defer(() => this.http.post<Clip>(`${this.base}/games/${gameId}/clips`, input));
  }

  updateClip$(clipId: string, patch: UpdateClipInput): Observable<Clip> {
    return defer(() => this.http.patch<Clip>(`${this.base}/clips/${clipId}`, patch));
  }

  removeClip$(clipId: string): Observable<void> {
    return defer(() => this.http.delete<void>(`${this.base}/clips/${clipId}`));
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
