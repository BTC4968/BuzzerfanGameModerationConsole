import { TestBed } from '@angular/core/testing';

import { ParticipantSelectionService } from './participant-selection.service';

describe('ParticipantSelectionService', () => {
  let service: ParticipantSelectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ParticipantSelectionService],
    });

    service = TestBed.inject(ParticipantSelectionService);
  });

  it('should expose the participant hierarchy from the shared data source', () => {
    expect(service.leagues().length).toBeGreaterThanOrEqual(1);
    expect(service.divisions().length).toBeGreaterThanOrEqual(1);
    expect(service.homeClubs().length).toBeGreaterThan(0);
    expect(service.awayClubs().length).toBeGreaterThan(0);
  });

  it('should create a match state from the selected clubs', () => {
    const match = service.createMatchState();

    expect(match.home.club.name).toBe('Arsenal FC');
    expect(match.away.club.name).toBe('Manchester United');
    expect(match.home.activePlayers.length + match.home.benchPlayers.length).toBe(
      match.home.club.players.length,
    );
    expect(match.away.activePlayers.length + match.away.benchPlayers.length).toBe(
      match.away.club.players.length,
    );
  });
});
