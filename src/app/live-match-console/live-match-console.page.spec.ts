import { TestBed } from '@angular/core/testing';

import { LiveMatchConsolePage } from './live-match-console.page';
import { MatchConsoleStateService } from './services/match-console-state.service';
import { ParticipantSelectionService } from './services/participant-selection.service';
import { RosterPlayerSelection } from './models/roster-player-selection.model';

interface LiveMatchConsolePageTestHarness {
  selectRosterPlayer: LiveMatchConsolePage['selectRosterPlayer'];
  clearRosterSelection: LiveMatchConsolePage['clearRosterSelection'];
  openPlayerAction: LiveMatchConsolePage['openPlayerAction'];
  selectActionCounterpartPlayer: LiveMatchConsolePage['selectActionCounterpartPlayer'];
  confirmPlayerAction: LiveMatchConsolePage['confirmPlayerAction'];
  selectedRosterPlayer: () => RosterPlayerSelection | null;
}

describe('LiveMatchConsolePage', () => {
  let component: LiveMatchConsolePage;
  let state: MatchConsoleStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LiveMatchConsolePage],
      providers: [MatchConsoleStateService, ParticipantSelectionService],
    });

    const fixture = TestBed.createComponent(LiveMatchConsolePage);
    component = fixture.componentInstance;
    state = TestBed.inject(MatchConsoleStateService);
    fixture.detectChanges();
  });

  it('should confirm a card action for the selected player', () => {
    state.setRunning(true);

    const player = state.homeBoard().fieldPlayers[0];
    const harness = component as unknown as LiveMatchConsolePageTestHarness;
    harness.openPlayerAction('card-yellow', 'home', player);
    harness.confirmPlayerAction();

    expect(state.homeBoard().cards.length).toBe(1);
    expect(state.homeBoard().fieldPlayers.find((candidate) => candidate.id === player.id)?.yellowCards).toBe(1);
  });

  it('should confirm a substitution action with the counterpart selector', () => {
    state.setRunning(true);

    const playerOut = state.homeBoard().fieldPlayers[0];
    const playerIn = state.homeBoard().benchPlayers.find((candidate) => candidate.status === 'active');

    expect(playerIn).toBeDefined();

    const harness = component as unknown as LiveMatchConsolePageTestHarness;
    harness.openPlayerAction('sub-out', 'home', playerOut);
    harness.selectActionCounterpartPlayer(playerIn?.id ?? '');
    harness.confirmPlayerAction();

    expect(state.homeBoard().substitutions.length).toBe(1);
    expect(state.homeBoard().fieldPlayers.find((candidate) => candidate.id === playerOut.id)).toBeUndefined();
  });

  it('should keep only one roster player selected at a time', () => {
    const harness = component as unknown as LiveMatchConsolePageTestHarness;
    const homePlayer = state.homeBoard().fieldPlayers[0];
    const awayPlayer = state.awayBoard().fieldPlayers[0];

    expect(homePlayer).toBeDefined();
    expect(awayPlayer).toBeDefined();

    harness.selectRosterPlayer('home', homePlayer);
    expect(harness.selectedRosterPlayer()).toEqual({ side: 'home', playerId: homePlayer.id });

    harness.selectRosterPlayer('away', awayPlayer);
    expect(harness.selectedRosterPlayer()).toEqual({ side: 'away', playerId: awayPlayer.id });
  });

  it('should toggle roster selection off when the same player is clicked twice', () => {
    const harness = component as unknown as LiveMatchConsolePageTestHarness;
    const player = state.homeBoard().fieldPlayers[0];

    expect(player).toBeDefined();

    harness.selectRosterPlayer('home', player);
    expect(harness.selectedRosterPlayer()).toEqual({ side: 'home', playerId: player.id });

    harness.selectRosterPlayer('home', player);
    expect(harness.selectedRosterPlayer()).toBeNull();
  });

  it('should clear roster selection from the overlay empty space', () => {
    const harness = component as unknown as LiveMatchConsolePageTestHarness;
    const player = state.homeBoard().fieldPlayers[0];

    expect(player).toBeDefined();

    harness.selectRosterPlayer('home', player);
    expect(harness.selectedRosterPlayer()).toEqual({ side: 'home', playerId: player.id });

    harness.clearRosterSelection();
    expect(harness.selectedRosterPlayer()).toBeNull();
  });
});
