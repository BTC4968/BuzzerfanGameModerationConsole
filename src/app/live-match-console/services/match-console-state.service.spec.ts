import { TestBed } from '@angular/core/testing';

import { ParticipantSelectionService } from './participant-selection.service';
import { MatchConsoleStateService } from './match-console-state.service';

describe('MatchConsoleStateService', () => {
  let state: MatchConsoleStateService;
  let setup: ParticipantSelectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MatchConsoleStateService, ParticipantSelectionService],
    });

    state = TestBed.inject(MatchConsoleStateService);
    setup = TestBed.inject(ParticipantSelectionService);
    state.loadMatch(setup.createMatchState());
  });

  it('should load match state from the participant setup', () => {
    expect(state.homeBoard().clubName).toBe('Arsenal FC');
    expect(state.awayBoard().clubName).toBe('Manchester United');
    expect(state.homeBoard().roster.length).toBe(
      state.homeBoard().fieldPlayers.length + state.homeBoard().benchPlayers.length,
    );
    expect(state.matchState().status).toBe('not_started');
    expect(state.matchState().phase).toBe('not_started');
  });

  it('should queue future substitutions and commit them on the scheduled minute', () => {
    const homeBoard = state.homeBoard();
    const fieldCount = homeBoard.fieldPlayers.length;
    const benchCount = homeBoard.benchPlayers.length;

    state.setRunning(true);

    state.addSubstitution({
      side: 'home',
      playerOutId: homeBoard.fieldPlayers[0].id,
      playerInId: homeBoard.benchPlayers[0].id,
      minute: 2,
    });

    expect(state.homeBoard().substitutions[0].right).toContain('Queued 2');

    for (let index = 0; index < 120; index += 1) {
      state.tick();
    }

    expect(state.homeBoard().substitutions[0].right).toBe("2'");
    expect(state.homeBoard().fieldPlayers.length).toBe(fieldCount);
    expect(state.homeBoard().benchPlayers.length).toBe(benchCount);
  });

  it('should transition from first half to halftime and resume into the second half', () => {
    state.setRunning(true);

    for (let index = 0; index < 45 * 60; index += 1) {
      state.tick();
    }

    expect(state.currentMinute()).toBe(45);
    expect(state.matchState().phase).toBe('halftime');
    expect(state.matchState().status).toBe('halftime');
    expect(state.isRunning()).toBe(false);

    state.setRunning(true);

    expect(state.matchState().phase).toBe('second_half');
    expect(state.matchState().status).toBe('live');
    expect(state.isRunning()).toBe(true);
  });

  it('should undo and redo the latest visible change', () => {
    state.setRunning(true);

    state.updateStat('home', 'goals', 1);

    expect(state.homeBoard().score).toBe(1);
    expect(state.canUndo()).toBe(true);
    expect(state.canRedo()).toBe(false);

    expect(state.undo()).toBe(true);
    expect(state.homeBoard().score).toBe(0);
    expect(state.canRedo()).toBe(true);

    expect(state.redo()).toBe(true);
    expect(state.homeBoard().score).toBe(1);
    expect(state.canRedo()).toBe(false);
  });

  it('should add a first-half phase marker when the match starts', () => {
    state.setRunning(true);

    const timeline = state.timeline();

    expect(timeline[0].kind).toBe('phase');
    expect(timeline[0].title).toBe('1st half started');
  });

  it('should mark a player as sent off on a direct red card', () => {
    state.setRunning(true);

    const homeBoard = state.homeBoard();
    const playerId = homeBoard.fieldPlayers[0].id;

    state.addCard({
      side: 'home',
      playerId,
      minute: state.currentMinute(),
      cardType: 'red',
    });

    const player = state.homeBoard().fieldPlayers.find((candidate) => candidate.id === playerId);

    expect(player?.status).toBe('sent_off');
    expect(player?.yellowCards).toBe(0);
  });

  it('should rewind the timer to a prior branch point and continue editing from there', () => {
    state.setRunning(true);

    for (let index = 0; index < 120; index += 1) {
      state.tick();
    }

    state.updateStat('home', 'goals', 1);

    expect(state.homeBoard().score).toBe(1);
    expect(state.timeline().filter((event) => event.kind === 'goal')).toHaveLength(1);

    state.seekTimer(60);

    expect(state.currentMinute()).toBe(1);
    expect(state.homeBoard().score).toBe(0);
    expect(state.timeline().filter((event) => event.kind === 'goal')).toHaveLength(0);

    state.updateStat('home', 'goals', 1);

    expect(state.homeBoard().score).toBe(1);
    expect(state.timeline().filter((event) => event.kind === 'goal')).toHaveLength(1);
  });

  it('should allow seeking the timer into the future and cap it at 90 minutes', () => {
    state.setRunning(true);

    for (let index = 0; index < 120; index += 1) {
      state.tick();
    }

    state.seekTimer(180);

    expect(state.timerDisplay()).toBe('03:00');
    expect(state.currentMinute()).toBe(3);
    expect(state.matchState().phase).toBe('first_half');
    expect(state.matchState().status).toBe('live');

    state.seekTimer(45 * 60);

    expect(state.timerDisplay()).toBe('45:00');
    expect(state.currentMinute()).toBe(45);
    expect(state.matchState().phase).toBe('halftime');
    expect(state.matchState().status).toBe('halftime');
    expect(state.isRunning()).toBe(false);

    state.seekTimer(91 * 60);

    expect(state.timerDisplay()).toBe('90:00');
    expect(state.currentMinute()).toBe(90);
    expect(state.matchState().phase).toBe('full_time');
    expect(state.matchState().status).toBe('full_time');
    expect(state.isRunning()).toBe(false);
  });

  it('should convert a second yellow card into a red and keep the yellow count', () => {
    state.setRunning(true);

    const homeBoard = state.homeBoard();
    const playerId = homeBoard.fieldPlayers[0].id;

    state.addCard({
      side: 'home',
      playerId,
      minute: state.currentMinute(),
      cardType: 'yellow',
    });

    state.addCard({
      side: 'home',
      playerId,
      minute: state.currentMinute(),
      cardType: 'yellow',
    });

    const player = state.homeBoard().fieldPlayers.find((candidate) => candidate.id === playerId);
    const lastCard = state.homeBoard().cards.at(-1);

    expect(player?.status).toBe('sent_off');
    expect(player?.yellowCards).toBe(2);
    expect(lastCard?.left).toBe('Red');
  });

  it('should move a substituted player to the bench and disable them', () => {
    state.setRunning(true);

    const homeBoard = state.homeBoard();
    const playerOut = homeBoard.fieldPlayers[0];
    const playerIn = homeBoard.benchPlayers[0];

    state.addSubstitution({
      side: 'home',
      playerOutId: playerOut.id,
      playerInId: playerIn.id,
      minute: state.currentMinute(),
    });

    expect(state.homeBoard().fieldPlayers.find((candidate) => candidate.id === playerOut.id)).toBeUndefined();
    expect(
      state.homeBoard().benchPlayers.find((candidate) => candidate.id === playerOut.id)?.status,
    ).toBe('subbed_out');
    expect(
      state.homeBoard().fieldPlayers.find((candidate) => candidate.id === playerIn.id)?.status,
    ).toBe('active');
  });

  it('should restore players when a committed substitution is removed', () => {
    state.setRunning(true);

    const homeBoard = state.homeBoard();
    const playerOut = homeBoard.fieldPlayers[0];
    const playerIn = homeBoard.benchPlayers[0];

    state.addSubstitution({
      side: 'home',
      playerOutId: playerOut.id,
      playerInId: playerIn.id,
      minute: state.currentMinute(),
    });

    const substitutionId = state.homeBoard().substitutions[0]?.id;

    expect(substitutionId).toBeDefined();

    state.removeSubstitution('home', substitutionId ?? '');

    expect(
      state.homeBoard().fieldPlayers.find((candidate) => candidate.id === playerOut.id)?.status,
    ).toBe('active');
    expect(
      state.homeBoard().benchPlayers.find((candidate) => candidate.id === playerOut.id),
    ).toBeUndefined();
    expect(
      state.homeBoard().benchPlayers.find((candidate) => candidate.id === playerIn.id)?.status,
    ).toBe('active');
  });
});
