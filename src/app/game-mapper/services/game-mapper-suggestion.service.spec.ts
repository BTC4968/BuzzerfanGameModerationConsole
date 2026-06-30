import { GameMapperSuggestionService } from './game-mapper-suggestion.service';

describe('GameMapperSuggestionService', () => {
  const service = new GameMapperSuggestionService();

  it('prefills the quick-add event from the active selection and recent activity', () => {
    const suggestion = service.suggestEvent({
      currentTimeSec: 1253,
      selectedHalf: 'first',
      selectedTeamId: 'home-team',
      selectedTeamName: 'FC Palm City',
      selectedPlayerId: '',
      selectedPlayerName: '',
      selectedActionLabel: '',
      selectedOutcomeLabel: '',
      selectedZone: '',
      lineups: {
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
            {
              id: 'p-8',
              teamId: 'home-team',
              squadNumber: 8,
              displayName: 'Musa R.',
              position: 'MF',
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
      },
      activityEntries: [
        {
          id: 'e-2',
          minute: '20:53',
          team: 'FC Palm City',
          player: 'Adama K.',
          action: 'Shot',
          outcome: 'On target',
          zone: 'CM',
          mappedBy: 'Alex',
        },
      ],
    });

    expect(suggestion).not.toBeNull();
    expect(suggestion).toEqual({
      videoTimestampSec: 1253,
      videoTimestamp: '20:53',
      half: 'first',
      teamId: 'home-team',
      teamName: 'FC Palm City',
      playerId: 'p-10',
      playerName: 'Adama K.',
      actionLabel: 'Shot',
      outcomeLabel: 'On target',
      zone: 'CM',
      source: 'selection',
    });
  });

  it('uses recent activity as the anchor while keeping the first lineup team when no selection is present', () => {
    const suggestion = service.suggestEvent({
      activityEntries: [
        {
          id: 'e-3',
          minute: '67:12',
          team: 'Riverside Rovers',
          player: 'Chris N.',
          action: 'Foul',
          outcome: 'Lost',
          zone: 'R4',
          mappedBy: 'Alex',
        },
        {
          id: 'e-2',
          minute: '20:53',
          team: 'FC Palm City',
          player: 'Adama K.',
          action: 'Shot',
          outcome: 'On target',
          zone: 'CM',
          mappedBy: 'Alex',
        },
      ],
      lineups: {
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
      },
      currentTimeSec: 67 * 60 + 12,
    });

    expect(suggestion).not.toBeNull();
    expect(suggestion?.teamName).toBe('FC Palm City');
    expect(suggestion?.playerName).toBe('Adama K.');
    expect(suggestion?.actionLabel).toBe('Foul');
    expect(suggestion?.outcomeLabel).toBe('Lost');
    expect(suggestion?.zone).toBe('R4');
    expect(suggestion?.videoTimestamp).toBe('67:12');
    expect(suggestion?.half).toBe('second');
    expect(suggestion?.source).toBe('activity');
  });

  it('returns null when there is no useful context to anchor a suggestion', () => {
    const suggestion = service.suggestEvent({
      lineups: null,
      activityEntries: [],
      currentTimeSec: null,
    });

    expect(suggestion).toBeNull();
  });

  it('falls back to the first lineup team and player when there is no selection', () => {
    const suggestion = service.suggestEvent({
      lineups: {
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
      },
      activityEntries: [],
      currentTimeSec: 32 * 60 + 15,
    });

    expect(suggestion).not.toBeNull();
    expect(suggestion?.teamName).toBe('FC Palm City');
    expect(suggestion?.playerName).toBe('Adama K.');
    expect(suggestion?.actionLabel).toBe('Pass');
    expect(suggestion?.outcomeLabel).toBe('Complete');
    expect(suggestion?.zone).toBe('RC3');
    expect(suggestion?.videoTimestamp).toBe('32:15');
    expect(suggestion?.source).toBe('mixed');
  });

  it('keeps UI-friendly zone labels intact when they are already supplied', () => {
    const suggestion = service.suggestEvent({
      currentTimeSec: 1253,
      selectedHalf: 'first',
      selectedTeamId: 'home-team',
      selectedTeamName: 'FC Palm City',
      selectedPlayerId: '',
      selectedPlayerName: '',
      selectedActionLabel: 'Shot',
      selectedOutcomeLabel: 'On target',
      selectedZone: 'LC3',
      lineups: {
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
      },
      activityEntries: [],
    });

    expect(suggestion).not.toBeNull();
    expect(suggestion?.zone).toBe('LC3');
  });
});
