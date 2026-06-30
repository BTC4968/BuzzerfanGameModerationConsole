import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { GAME_MAPPER_API_BASE_URL } from '../config/api.config';
import { GameMapperStore } from './game-mapper-store.service';

const API = `${GAME_MAPPER_API_BASE_URL}/api`;

describe('GameMapperStore', () => {
  let store: GameMapperStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), GameMapperStore],
    });
    store = TestBed.inject(GameMapperStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('maps a live Game onto the workspace view model', async () => {
    const promise = firstValueFrom(store.loadGames$());

    const req = http.expectOne((r) => r.url === `${API}/games`);
    req.flush({
      data: [
        {
          id: 'srv-generated-id',
          title: 'FC Palm City vs Riverside Rovers',
          slug: GameMapperStore.DEFAULT_GAME_SLUG,
          homeTeamId: 'home-1',
          awayTeamId: 'away-1',
          competition: 'Championship 2026',
          venueName: 'Arena Stadium',
          venueLocation: 'Eldoria',
          scheduledAt: '2026-05-24T11:20:00Z',
          status: 'in_progress',
          coverImageUrl: null,
          videoUrl: 'https://www.youtube.com/watch?v=abc',
          durationSec: 5760,
          organisationId: null,
          eventCount: 4,
          clipCount: 2,
          createdAt: '2026-05-20T00:00:00Z',
          updatedAt: '2026-05-20T00:00:00Z',
        },
      ],
      page: 1,
      pageSize: 100,
      total: 1,
      totalPages: 1,
    });

    const [game] = await promise;
    expect(game.id).toBe('srv-generated-id');
    expect(game.slug).toBe(GameMapperStore.DEFAULT_GAME_SLUG);
    expect(game.homeTeam).toBe('FC Palm City');
    expect(game.awayTeam).toBe('Riverside Rovers');
    expect(game.league).toBe('Championship 2026');
    expect(game.venue).toBe('Arena Stadium, Eldoria');
    expect(game.durationMinutes).toBe(96);
    // in_progress -> live, and the missing cover falls back to a seeded image.
    expect(game.status).toBe('live');
    expect(game.coverImageUrl).toContain(GameMapperStore.DEFAULT_GAME_SLUG);
  });

  it('fails soft to an empty list when the games request errors', async () => {
    const promise = firstValueFrom(store.loadGames$());
    http.expectOne((r) => r.url === `${API}/games`).flush('nope', {
      status: 401,
      statusText: 'Unauthorized',
    });
    expect(await promise).toEqual([]);
  });

  it('maps events and clips into the workspace, formatting seconds to mm:ss and enums to labels', async () => {
    const promise = firstValueFrom(store.loadWorkspace$('game-1'));

    http.expectOne((r) => r.url === `${API}/games/game-1/events`).flush([
      {
        id: 'ev-1',
        gameId: 'game-1',
        videoTimestampSec: 1663,
        half: 'first',
        teamId: 't1',
        teamName: 'FC Palm City',
        teamCode: 'FPC',
        playerId: 'p9',
        playerDisplayName: 'Erling Haaland',
        playerSquadNumber: 9,
        action: 'shot',
        outcome: 'on_target',
        intensity: 'high',
        zone: 'C2',
        mappedByUserId: 'u1',
        mappedByName: 'Djani Cviko',
        createdAt: '2026-05-24T11:20:00Z',
        updatedAt: '2026-05-24T11:20:00Z',
      },
    ]);
    http.expectOne((r) => r.url === `${API}/games/game-1/clips`).flush([
      {
        id: 'clip-1',
        gameId: 'game-1',
        startSec: 2207,
        endSec: 2232,
        title: 'Goal',
        comment: null,
        eventId: null,
        clippedByUserId: 'u1',
        clippedByName: 'Djani Cviko',
        createdAt: '2026-05-24T11:20:00Z',
        updatedAt: '2026-05-24T11:20:00Z',
      },
    ]);

    const { activity, clips } = await promise;
    expect(activity[0].minute).toBe('27:43');
    expect(activity[0].action).toBe('Shot');
    expect(activity[0].outcome).toBe('On target');
    expect(activity[0].zone).toBe('C2');
    expect(activity[0].mappedBy).toBe('Djani Cviko');
    expect(clips[0].range).toBe('36:47 - 37:12');
    expect(clips[0].duration).toBe('00:25');
  });

  it('normalizes backend zone codes into UI-friendly activity zones', async () => {
    const promise = firstValueFrom(store.loadWorkspace$('game-1'));

    http.expectOne((r) => r.url === `${API}/games/game-1/events`).flush([
      {
        id: 'ev-1',
        gameId: 'game-1',
        videoTimestampSec: 1663,
        half: 'first',
        teamId: 't1',
        teamName: 'FC Palm City',
        teamCode: 'FPC',
        playerId: 'p9',
        playerDisplayName: 'Erling Haaland',
        playerSquadNumber: 9,
        action: 'shot',
        outcome: 'on_target',
        intensity: 'high',
        zone: 'B3',
        mappedByUserId: 'u1',
        mappedByName: 'Djani Cviko',
        createdAt: '2026-05-24T11:20:00Z',
        updatedAt: '2026-05-24T11:20:00Z',
      },
    ]);
    http.expectOne((r) => r.url === `${API}/games/game-1/clips`).flush([]);

    const { activity } = await promise;
    expect(activity[0].zone).toBe('LC3');
  });

  it('keeps the other leg when one of events/clips fails', async () => {
    const promise = firstValueFrom(store.loadWorkspace$('game-1'));
    http
      .expectOne((r) => r.url === `${API}/games/game-1/events`)
      .flush('boom', { status: 500, statusText: 'Server Error' });
    http.expectOne((r) => r.url === `${API}/games/game-1/clips`).flush([]);

    const { activity, clips } = await promise;
    expect(activity).toEqual([]);
    expect(clips).toEqual([]);
  });
});
