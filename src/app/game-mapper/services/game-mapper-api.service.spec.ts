import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { GAME_MAPPER_API_BASE_URL } from '../config/api.config';
import { GameMapperApi } from './game-mapper-api.service';

const API = `${GAME_MAPPER_API_BASE_URL}/api`;

describe('GameMapperApi', () => {
  let api: GameMapperApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), GameMapperApi],
    });
    api = TestBed.inject(GameMapperApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists games with only the provided query params and returns the paginated envelope', async () => {
    const promise = firstValueFrom(
      api.listGames$({ search: 'palm', status: 'in_progress', page: 2 }),
    );

    const req = http.expectOne((r) => r.url === `${API}/games`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('palm');
    expect(req.request.params.get('status')).toBe('in_progress');
    expect(req.request.params.get('page')).toBe('2');
    // Untouched params are not sent.
    expect(req.request.params.has('pageSize')).toBe(false);

    req.flush({ data: [], page: 2, pageSize: 20, total: 0, totalPages: 0 });
    const result = await promise;
    expect(result.page).toBe(2);
    expect(result.data).toEqual([]);
  });

  it('fetches lineups for a game', async () => {
    const promise = firstValueFrom(api.getLineups$('game-1'));
    const req = http.expectOne(`${API}/games/game-1/lineups`);
    expect(req.request.method).toBe('GET');
    req.flush({ home: {}, away: {} });
    await promise;
  });

  it('lists events with filters as query params', async () => {
    const promise = firstValueFrom(
      api.listEvents$('game-1', { teamId: 't1', action: 'shot' }),
    );
    const req = http.expectOne((r) => r.url === `${API}/games/game-1/events`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('teamId')).toBe('t1');
    expect(req.request.params.get('action')).toBe('shot');
    req.flush([]);
    await promise;
  });

  it('creates an event under the game and posts the body unchanged', async () => {
    const body = {
      videoTimestampSec: 1935,
      half: 'first' as const,
      teamId: 't1',
      playerId: 'p9',
      action: 'shot' as const,
      outcome: 'on_target' as const,
      intensity: 'high' as const,
      zone: 'D7',
    };
    const promise = firstValueFrom(api.createEvent$('game-1', body));
    const req = http.expectOne(`${API}/games/game-1/events`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
    await promise;
  });

  it('updates an event on the flat /events/:id path, not under the game', async () => {
    const promise = firstValueFrom(api.updateEvent$('event-1', { zone: 'A1' }));
    const req = http.expectOne(`${API}/events/event-1`);
    expect(req.request.method).toBe('PATCH');
    req.flush({});
    await promise;
  });

  it('exports events as a blob attachment', async () => {
    const promise = firstValueFrom(api.exportEvents$('game-1'));
    const req = http.expectOne((r) => r.url === `${API}/games/game-1/events/export`);
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['csv']));
    await promise;
  });

  it('creates a clip under the game and deletes one on the flat /clips/:id path', async () => {
    const createPromise = firstValueFrom(
      api.createClip$('game-1', { startSec: 10, endSec: 20, title: 'chance' }),
    );
    const createReq = http.expectOne(`${API}/games/game-1/clips`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({});
    await createPromise;

    const removePromise = firstValueFrom(api.removeClip$('clip-1'));
    const removeReq = http.expectOne(`${API}/clips/clip-1`);
    expect(removeReq.request.method).toBe('DELETE');
    removeReq.flush(null);
    await removePromise;
  });
});
