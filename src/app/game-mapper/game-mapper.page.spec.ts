import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../auth/auth.service';
import { GameMapperPage } from './game-mapper.page';
import { GameMapperStore } from './services/game-mapper-store.service';
import {
  GameMapperEventSuggestion,
  GameMapperSuggestionService,
} from './services/game-mapper-suggestion.service';

interface QueuePlayerStub {
  destroy: () => void;
  stopVideo: () => void;
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  getDuration: () => number;
  getCurrentTime: () => number;
}

interface GameMapperPageTestHarness {
  videoQueue: {
    set(value: { id: string; label: string; url: string; videoId?: string; startSeconds?: number }[]): void;
  };
  activeQueueIndex: { set(value: number): void; (): number };
  player: QueuePlayerStub | null;
  playerReady: boolean;
  nextInQueue(): void;
  previousInQueue(): void;
  onPlayerStateChange(event: { data: number; target: QueuePlayerStub }): void;
}

describe('GameMapperPage', () => {
  const suggestion: GameMapperEventSuggestion = {
    videoTimestampSec: 1253,
    videoTimestamp: '20:53',
    half: 'second',
    teamId: 'home-team',
    teamName: 'FC Palm City',
    playerId: 'p-10',
    playerName: 'Adama K.',
    actionLabel: 'Shot',
    outcomeLabel: 'On target',
    zone: 'CM',
    source: 'mixed',
  };

  let createEventCalls: [string, unknown][];
  let suggestEventCalls: unknown[];
  let storeMock: {
    createEvent$: (gameId: string, input: unknown) => Observable<unknown>;
  };

  let suggestionMock: {
    suggestEvent: (context: unknown) => GameMapperEventSuggestion | null;
  };

  beforeEach(() => {
    createEventCalls = [];
    suggestEventCalls = [];
    storeMock = {
      createEvent$: (gameId: string, input: unknown) => {
        createEventCalls.push([gameId, input]);
        return of({
          id: 'ev-1',
          gameId: 'game-1',
          videoTimestampSec: 1253,
          half: 'second',
          teamId: 'home-team',
          teamName: 'FC Palm City',
          teamCode: 'FCP',
          playerId: 'p-10',
          playerDisplayName: 'Adama K.',
          playerSquadNumber: 10,
          action: 'shot',
          outcome: 'on_target',
          intensity: 'medium',
          zone: 'C4',
          mappedByUserId: 'u-1',
          mappedByName: 'Alex',
          createdAt: '2026-06-10T10:00:00Z',
          updatedAt: '2026-06-10T10:00:00Z',
        });
      },
    };

    suggestionMock = {
      suggestEvent: (context: unknown) => {
        suggestEventCalls.push(context);
        return suggestion;
      },
    };

    TestBed.configureTestingModule({
      imports: [GameMapperPage],
      providers: [
        { provide: GameMapperStore, useValue: storeMock },
        { provide: GameMapperSuggestionService, useValue: suggestionMock },
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: 'u-1',
              email: 'alex@example.com',
              displayName: 'Alex',
              role: 'admin',
            }),
          },
        },
      ],
    });
  });

  afterEach(() => {
    delete (window as Window & { YT?: unknown }).YT;
  });

  it('prefills the existing quick-add form from the suggestion helper without saving', () => {
    const fixture = TestBed.createComponent(GameMapperPage);
    const component = fixture.componentInstance as GameMapperPage & {
      games: { set(value: unknown): void };
      selectedGameId: { set(value: string): void };
      lineups: { set(value: unknown): void };
      selectedTeam: { set(value: string): void };
      selectedTeamId: { set(value: string): void };
      selectedPlayer: { set(value: string): void };
      selectedPlayerId: { set(value: string): void };
      selectedAction: { set(value: string): void };
      selectedOutcome: { set(value: string): void };
      selectedZone: { set(value: string): void };
      selectedTime: { set(value: string): void };
      selectedHalf: { set(value: string): void };
      playerCurrentTime: { set(value: number): void };
      activityEntries: { set(value: unknown): void };
      applyEventSuggestion(): void;
      addEvent(): void;
      writeError: { set(value: string | null): void; (): string | null };
    };

    component.games.set([
      {
        id: 'game-1',
        slug: 'fc-palm-city-vs-riverside-rovers',
        homeTeam: 'FC Palm City',
        awayTeam: 'Riverside Rovers',
        league: 'Championship',
        venue: 'Arena Stadium',
        kickoffAt: '2026-06-10T08:00:00Z',
        durationMinutes: 90,
        status: 'live',
        coverImageUrl: 'https://picsum.photos/seed/game-1/320/180',
        videoUrl: 'https://www.youtube.com/watch?v=abc123',
      },
    ]);
    component.selectedGameId.set('game-1');
    component.lineups.set({
      home: {
        id: 'home-team',
        name: 'FC Palm City',
        shortName: 'FCP',
        code: 'FCP',
        crestUrl: null,
        primaryColor: '#fff',
        accentColor: '#000',
        players: [
          {
            id: 'p-10',
            teamId: 'home-team',
            squadNumber: 10,
            displayName: 'Adama K.',
            position: 'FW',
          },
        ],
      },
      away: {
        id: 'away-team',
        name: 'Riverside Rovers',
        shortName: 'RIV',
        code: 'RIV',
        crestUrl: null,
        primaryColor: '#222',
        accentColor: '#ddd',
        players: [
          {
            id: 'p-4',
            teamId: 'away-team',
            squadNumber: 4,
            displayName: 'Chris N.',
            position: 'DF',
          },
        ],
      },
    });
    component.activityEntries.set([]);
    component.playerCurrentTime.set(1253);

    component.applyEventSuggestion();

    expect(suggestEventCalls).toHaveLength(1);
    expect(component.selectedTime()).toBe('20:53');
    expect(component.selectedHalf()).toBe('2nd Half');
    expect(component.selectedTeam()).toBe('FC Palm City');
    expect(component.selectedTeamId()).toBe('home-team');
    expect(component.selectedPlayer()).toBe('Adama K.');
    expect(component.selectedPlayerId()).toBe('p-10');
    expect(component.selectedAction()).toBe('Shot');
    expect(component.selectedOutcome()).toBe('On target');
    expect(component.selectedZone()).toBe('CM');
    expect(createEventCalls).toHaveLength(0);
  });

  it('still saves only through Add Event after the form has been prefixed', () => {
    const fixture = TestBed.createComponent(GameMapperPage);
    const component = fixture.componentInstance as GameMapperPage & {
      games: { set(value: unknown): void };
      selectedGameId: { set(value: string): void };
      lineups: { set(value: unknown): void };
      selectedTeam: { set(value: string): void };
      selectedTeamId: { set(value: string): void };
      selectedPlayer: { set(value: string): void };
      selectedPlayerId: { set(value: string): void };
      selectedAction: { set(value: string): void };
      selectedOutcome: { set(value: string): void };
      selectedZone: { set(value: string): void };
      selectedTime: { set(value: string): void };
      selectedHalf: { set(value: string): void };
      playerCurrentTime: { set(value: number): void };
      activityEntries: { set(value: unknown): void };
      addEvent(): void;
      applyEventSuggestion(): void;
    };

    component.games.set([
      {
        id: 'game-1',
        slug: 'fc-palm-city-vs-riverside-rovers',
        homeTeam: 'FC Palm City',
        awayTeam: 'Riverside Rovers',
        league: 'Championship',
        venue: 'Arena Stadium',
        kickoffAt: '2026-06-10T08:00:00Z',
        durationMinutes: 90,
        status: 'live',
        coverImageUrl: 'https://picsum.photos/seed/game-1/320/180',
        videoUrl: 'https://www.youtube.com/watch?v=abc123',
      },
    ]);
    component.selectedGameId.set('game-1');
    component.lineups.set({
      home: {
        id: 'home-team',
        name: 'FC Palm City',
        shortName: 'FCP',
        code: 'FCP',
        crestUrl: null,
        primaryColor: '#fff',
        accentColor: '#000',
        players: [
          {
            id: 'p-10',
            teamId: 'home-team',
            squadNumber: 10,
            displayName: 'Adama K.',
            position: 'FW',
          },
        ],
      },
      away: {
        id: 'away-team',
        name: 'Riverside Rovers',
        shortName: 'RIV',
        code: 'RIV',
        crestUrl: null,
        primaryColor: '#222',
        accentColor: '#ddd',
        players: [],
      },
    });
    component.activityEntries.set([]);
    component.playerCurrentTime.set(1253);

    component.applyEventSuggestion();
    component.addEvent();

    expect(createEventCalls).toHaveLength(1);
    expect(createEventCalls[0]).toEqual([
      'game-1',
      {
        videoTimestampSec: 1253,
        half: 'second',
        teamId: 'home-team',
        playerId: 'p-10',
        action: 'shot',
        outcome: 'on_target',
        intensity: 'medium',
        zone: 'C4',
      },
    ]);
  });

  it('does not change the form when the suggestion helper throws', () => {
    suggestionMock = {
      suggestEvent: () => {
        throw new Error('boom');
      },
    };

    TestBed.overrideProvider(GameMapperSuggestionService, { useValue: suggestionMock });
    const fixture = TestBed.createComponent(GameMapperPage);
    const component = fixture.componentInstance as GameMapperPage & {
      games: { set(value: unknown): void };
      selectedGameId: { set(value: string): void };
      lineups: { set(value: unknown): void };
      selectedTeam: { set(value: string): void };
      selectedTeamId: { set(value: string): void };
      selectedPlayer: { set(value: string): void };
      selectedPlayerId: { set(value: string): void };
      selectedAction: { set(value: string): void };
      selectedOutcome: { set(value: string): void };
      selectedZone: { set(value: string): void };
      selectedTime: { set(value: string): void };
      selectedHalf: { set(value: string): void };
      playerCurrentTime: { set(value: number): void };
      activityEntries: { set(value: unknown): void };
      applyEventSuggestion(): void;
    };

    component.games.set([
      {
        id: 'game-1',
        slug: 'fc-palm-city-vs-riverside-rovers',
        homeTeam: 'FC Palm City',
        awayTeam: 'Riverside Rovers',
        league: 'Championship',
        venue: 'Arena Stadium',
        kickoffAt: '2026-06-10T08:00:00Z',
        durationMinutes: 90,
        status: 'live',
        coverImageUrl: 'https://picsum.photos/seed/game-1/320/180',
        videoUrl: 'https://www.youtube.com/watch?v=abc123',
      },
    ]);
    component.selectedGameId.set('game-1');
    component.lineups.set({
      home: {
        id: 'home-team',
        name: 'FC Palm City',
        shortName: 'FCP',
        code: 'FCP',
        crestUrl: null,
        primaryColor: '#fff',
        accentColor: '#000',
        players: [],
      },
      away: {
        id: 'away-team',
        name: 'Riverside Rovers',
        shortName: 'RIV',
        code: 'RIV',
        crestUrl: null,
        primaryColor: '#222',
        accentColor: '#ddd',
        players: [],
      },
    });
    component.activityEntries.set([]);

    const before = {
      time: component.selectedTime(),
      team: component.selectedTeam(),
      player: component.selectedPlayer(),
      action: component.selectedAction(),
      outcome: component.selectedOutcome(),
      zone: component.selectedZone(),
      half: component.selectedHalf(),
    };

    expect(() => component.applyEventSuggestion()).not.toThrow();
    expect(component.selectedTime()).toBe(before.time);
    expect(component.selectedTeam()).toBe(before.team);
    expect(component.selectedPlayer()).toBe(before.player);
    expect(component.selectedAction()).toBe(before.action);
    expect(component.selectedOutcome()).toBe(before.outcome);
    expect(component.selectedZone()).toBe(before.zone);
    expect(component.selectedHalf()).toBe(before.half);
  });

  it('moves to the next clip automatically when the current clip ends', () => {
    const fixture = TestBed.createComponent(GameMapperPage);
    const component = fixture.componentInstance as unknown as GameMapperPageTestHarness;

    component.videoQueue.set([
      { id: 'q-1', label: 'Clip 1', url: 'https://www.youtube.com/watch?v=abc12345678' },
      { id: 'q-2', label: 'Clip 2', url: 'https://www.youtube.com/watch?v=def12345678' },
    ]);
    component.activeQueueIndex.set(0);
    component.player = {
      destroy: vi.fn(),
      stopVideo: vi.fn(),
      loadVideoById: vi.fn(),
      cueVideoById: vi.fn(),
      getDuration: () => 120,
      getCurrentTime: () => 120,
    };
    (window as unknown as { YT?: { PlayerState: { UNSTARTED: number; ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number; CUED: number } } }).YT = {
      PlayerState: {
        UNSTARTED: -1,
        ENDED: 0,
        PLAYING: 1,
        PAUSED: 2,
        BUFFERING: 3,
        CUED: 5,
      },
    };

    component.onPlayerStateChange({ data: 0, target: component.player });

    expect(component.activeQueueIndex()).toBe(1);
  });

  it('keeps the previous clip in history when moving forward and restores it with previous', () => {
    const fixture = TestBed.createComponent(GameMapperPage);
    const component = fixture.componentInstance as unknown as GameMapperPageTestHarness;

    component.videoQueue.set([
      { id: 'q-1', label: 'Clip 1', url: 'https://www.youtube.com/watch?v=abc12345678' },
      { id: 'q-2', label: 'Clip 2', url: 'https://www.youtube.com/watch?v=def12345678' },
      { id: 'q-3', label: 'Clip 3', url: 'https://www.youtube.com/watch?v=ghi12345678' },
    ]);

    component.nextInQueue();
    component.nextInQueue();
    expect(component.activeQueueIndex()).toBe(2);

    component.previousInQueue();
    expect(component.activeQueueIndex()).toBe(1);

    component.previousInQueue();
    expect(component.activeQueueIndex()).toBe(0);
  });

  it('sends the clip start time to the player when switching between the same video', () => {
    const fixture = TestBed.createComponent(GameMapperPage);
    const component = fixture.componentInstance as unknown as GameMapperPageTestHarness;
    const loadVideoById = vi.fn();

    component.videoQueue.set([
      {
        id: 'q-1',
        label: 'Clip 1',
        url: 'https://www.youtube.com/watch?v=abc12345678&t=10s',
        videoId: 'abc12345678',
        startSeconds: 10,
      },
      {
        id: 'q-2',
        label: 'Clip 2',
        url: 'https://www.youtube.com/watch?v=abc12345678&t=90s',
        videoId: 'abc12345678',
        startSeconds: 90,
      },
    ]);
    component.activeQueueIndex.set(0);
    component.player = {
      destroy: vi.fn(),
      loadVideoById,
      cueVideoById: vi.fn(),
      stopVideo: vi.fn(),
      getDuration: () => 120,
      getCurrentTime: () => 10,
    };
    component.playerReady = true;

    component.nextInQueue();

    expect(loadVideoById).toHaveBeenCalledWith('abc12345678', 90);
    expect(component.activeQueueIndex()).toBe(1);
  });
});
