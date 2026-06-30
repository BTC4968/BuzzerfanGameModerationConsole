import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MatchConsoleStateService } from './match-console-state.service';
import { ParticipantSelectionService } from './participant-selection.service';
import { TimerService } from './timer.service';

describe('TimerService', () => {
  let timer: TimerService;
  let state: MatchConsoleStateService;
  let setup: ParticipantSelectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TimerService, MatchConsoleStateService, ParticipantSelectionService],
    });

    timer = TestBed.inject(TimerService);
    state = TestBed.inject(MatchConsoleStateService);
    setup = TestBed.inject(ParticipantSelectionService);
    state.loadMatch(setup.createMatchState());
  });

  afterEach(() => {
    timer.pause();
    vi.useRealTimers();
  });

  it('should advance the match timer while running', () => {
    const baseMinute = state.currentMinute();
    vi.useFakeTimers();

    timer.start();
    vi.advanceTimersByTime(60_000);

    expect(state.currentMinute()).toBe(baseMinute + 1);
    expect(state.timerStatus()).toBe('Live');
  });
});
