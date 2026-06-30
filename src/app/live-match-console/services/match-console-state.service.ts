import { computed, Injectable, signal } from '@angular/core';

import { CardType } from '../models/card-event.model';
import { Club } from '../models/club.model';
import { MatchPhase, MatchState, MatchStatus } from '../models/match-state.model';
import { MatchSide } from '../models/match-side.type';
import { MatchSideState } from '../models/match-side.model';
import { MatchStats } from '../models/match-stats.model';
import { Player, PlayerDisciplineStatus } from '../models/player.model';
import { SubstitutionEvent } from '../models/substitution-event.model';

export type StatKey = keyof MatchStats;
export type MatchPeriodLabel = '1st half' | 'Halftime' | '2nd half' | 'Full time';

export interface AddCardInput {
  readonly side: MatchSide;
  readonly playerId: string;
  readonly minute: number;
  readonly cardType: CardType;
}

export interface AddSubstitutionInput {
  readonly side: MatchSide;
  readonly playerOutId: string;
  readonly playerInId: string;
  readonly minute: number;
}

interface PendingSubstitution {
  readonly id: string;
  readonly side: MatchSide;
  readonly minute: number;
  readonly playerOutId: string;
  readonly playerOutName: string;
  readonly playerInId: string;
  readonly playerInName: string;
}

interface MatchConsoleSnapshot {
  readonly match: MatchState;
  readonly elapsedSeconds: number;
  readonly running: boolean;
  readonly pendingSubstitutions: readonly PendingSubstitution[];
  readonly goalEvents: readonly GoalTimelineEvent[];
  readonly phaseEvents: readonly TimelineEventView[];
}

export interface TeamBoardStatView {
  readonly key: StatKey;
  readonly label: string;
  readonly value: number;
  readonly unit?: string;
  readonly step?: number;
}

export interface TeamRosterView {
  readonly id: string;
  readonly jerseyNumber: number;
  readonly displayName: string;
  readonly position: string;
  readonly status: PlayerDisciplineStatus;
  readonly yellowCards: number;
}

export interface TeamBoardRowView {
  readonly id: string;
  readonly left: string;
  readonly middle: string;
  readonly right: string;
}

export interface TimelineEventView {
  readonly id: string;
  readonly minute: number;
  readonly side?: MatchSide;
  readonly sideLabel: string;
  readonly period: MatchPeriodLabel;
  readonly kind: 'card' | 'substitution' | 'goal' | 'phase';
  readonly cardType?: CardType;
  readonly title: string;
  readonly detail: string;
  readonly playerOutName?: string;
  readonly playerInName?: string;
  readonly createdAt: string;
}

interface GoalTimelineEvent {
  readonly id: string;
  readonly side: MatchSide;
  readonly minute: number;
  readonly scoreLine: string;
  readonly createdAt: string;
}

const emptyStats = (): MatchStats => ({
  goals: 0,
  shotsOnTarget: 0,
  shotsOffTarget: 0,
  freeKicks: 0,
  saves: 0,
  corners: 0,
  fouls: 0,
  possession: 50,
});

const emptyClub = (): Club => ({
  id: '',
  name: '',
  shortName: '',
  code: '',
  crestText: '',
  crestUrl: undefined,
  primaryColor: 'var(--color-surface)',
  accentColor: 'var(--color-border)',
  players: [],
});

const createEmptySideState = (): MatchSideState => ({
  club: emptyClub(),
  activePlayers: [],
  benchPlayers: [],
  cards: [],
  substitutions: [],
  stats: emptyStats(),
});

const createEmptyMatchState = (): MatchState => ({
  minute: 0,
  phase: 'not_started',
  status: 'not_started',
  home: createEmptySideState(),
  away: createEmptySideState(),
});

const matchStatusLabels: Record<MatchStatus, string> = {
  not_started: 'READY',
  live: 'Live',
  halftime: 'Halftime',
  full_time: 'Full Time',
};

const matchPhaseLabels: Record<MatchPhase, MatchPeriodLabel> = {
  not_started: '1st half',
  first_half: '1st half',
  halftime: 'Halftime',
  second_half: '2nd half',
  full_time: 'Full time',
};

const periodForMinute = (minute: number): MatchPeriodLabel => {
  if (minute <= 45) {
    return '1st half';
  }

  if (minute <= 90) {
    return '2nd half';
  }

  return 'Full time';
};

export interface TeamBoardView {
  readonly side: MatchSide;
  readonly crestText: string;
  readonly sideLabel: string;
  readonly clubName: string;
  readonly score: number;
  readonly opponentScore: number;
  readonly roster: readonly TeamRosterView[];
  readonly cards: readonly TeamBoardRowView[];
  readonly substitutions: readonly TeamBoardRowView[];
  readonly fieldPlayers: readonly TeamRosterView[];
  readonly benchPlayers: readonly TeamRosterView[];
  readonly stats: readonly TeamBoardStatView[];
}

@Injectable({ providedIn: 'root' })
export class MatchConsoleStateService {
  private readonly initialState = signal<MatchState>(createEmptyMatchState());
  private readonly match = signal<MatchState>(createEmptyMatchState());
  private readonly elapsedSeconds = signal(0);
  private readonly running = signal(false);
  private readonly pendingSubstitutions = signal<readonly PendingSubstitution[]>([]);
  private readonly goalEvents = signal<readonly GoalTimelineEvent[]>([]);
  private readonly phaseEvents = signal<readonly TimelineEventView[]>([]);
  private readonly history = signal<readonly MatchConsoleSnapshot[]>([]);
  private readonly historyIndex = signal(0);

  readonly matchState = this.match.asReadonly();
  readonly isRunning = this.running.asReadonly();
  readonly currentMinute = computed(() => this.match().minute);
  readonly currentPhase = computed(() => this.match().phase);
  readonly currentStatus = computed(() => this.match().status);
  readonly matchPhaseLabel = computed(() => matchPhaseLabels[this.match().phase]);
  readonly matchStatusLabel = computed(() => {
    const state = this.match();
    if (state.status === 'not_started') {
      return 'READY';
    }

    if (state.status === 'live') {
      return 'LIVE';
    }

    if (state.status === 'halftime') {
      return 'PAUSED';
    }

    if (state.status === 'full_time') {
      return 'FULL TIME';
    }

    return matchStatusLabels[state.status];
  });
  readonly timerStatus = computed(() => (this.running() ? 'Live' : 'Paused'));
  readonly timerDisplay = computed(() => {
    const totalSeconds = this.elapsedSeconds();
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  });
  readonly currentElapsedSeconds = computed(() => this.elapsedSeconds());

  readonly homeBoard = computed(() => this.toBoardView(this.match().home, this.match().away, 'home'));
  readonly awayBoard = computed(() => this.toBoardView(this.match().away, this.match().home, 'away'));
  readonly boards = computed(() => [this.homeBoard(), this.awayBoard()] as const);
  readonly timeline = computed(() => this.buildTimeline());
  readonly canUndo = computed(() => this.historyIndex() > 0);
  readonly canRedo = computed(() => this.historyIndex() < this.history().length - 1);

  setRunning(running: boolean): void {
    if (!running) {
      if (!this.running()) {
        return;
      }

      this.running.set(false);
      this.recordHistorySnapshot();
      return;
    }

    const current = this.match();

    if (current.status === 'full_time') {
      return;
    }

    if (current.status === 'halftime') {
      this.match.update((state) => ({
        ...state,
        phase: 'second_half',
        status: 'live',
      }));
      this.recordPhaseEvent('2nd half started', 45, '2nd half');
      this.running.set(true);
      this.recordHistorySnapshot();
      return;
    }

    if (current.status === 'not_started') {
      this.match.update((state) => ({
        ...state,
        phase: 'first_half',
        status: 'live',
      }));
      this.recordPhaseEvent('1st half started', 0, '1st half');
      this.running.set(true);
      this.recordHistorySnapshot();
      return;
    }

    this.running.set(true);
    this.recordHistorySnapshot();
  }

  resetMatch(): void {
    this.running.set(false);
    this.elapsedSeconds.set(this.initialState().minute * 60);
    this.match.set(structuredClone(this.initialState()));
    this.pendingSubstitutions.set([]);
    this.goalEvents.set([]);
    this.phaseEvents.set([]);
    this.seedHistory();
  }

  loadMatch(match: MatchState): void {
    const snapshot = structuredClone(match);
    this.running.set(false);
    this.initialState.set(snapshot);
    this.match.set(structuredClone(snapshot));
    this.elapsedSeconds.set(snapshot.minute * 60);
    this.pendingSubstitutions.set([]);
    this.goalEvents.set([]);
    this.phaseEvents.set([]);
    this.seedHistory();
  }

  tick(): void {
    if (!this.running() || this.match().status === 'full_time') {
      return;
    }

    const nextSeconds = this.elapsedSeconds() + 1;
    const nextMinute = Math.floor(nextSeconds / 60);
    this.elapsedSeconds.set(nextSeconds);
    this.match.update((state) => ({
      ...state,
      minute: nextMinute,
    }));

    this.runPendingSubstitutions(nextMinute);

    const currentPhase = this.match().phase;

    if (currentPhase === 'first_half' && nextSeconds >= 45 * 60) {
      this.elapsedSeconds.set(45 * 60);
      this.running.set(false);
      this.match.update((state) => ({
        ...state,
        minute: 45,
        phase: 'halftime',
        status: 'halftime',
      }));
      this.recordPhaseEvent('Halftime', 45, 'Halftime');
      this.recordHistorySnapshot();
      return;
    }

    if (currentPhase === 'second_half' && nextSeconds >= 90 * 60) {
      this.elapsedSeconds.set(90 * 60);
      this.running.set(false);
      this.match.update((state) => ({
        ...state,
        minute: 90,
        phase: 'full_time',
        status: 'full_time',
      }));
      this.recordPhaseEvent('Full time', 90, 'Full time');
      this.recordHistorySnapshot();
      return;
    }

    this.recordHistorySnapshot();
  }

  undo(): boolean {
    if (!this.canUndo()) {
      return false;
    }

    const nextIndex = this.historyIndex() - 1;
    const snapshot = this.history()[nextIndex];
    this.restoreSnapshot(snapshot);
    this.historyIndex.set(nextIndex);
    return true;
  }

  redo(): boolean {
    if (!this.canRedo()) {
      return false;
    }

    const nextIndex = this.historyIndex() + 1;
    const snapshot = this.history()[nextIndex];
    this.restoreSnapshot(snapshot);
    this.historyIndex.set(nextIndex);
    return true;
  }

  addCard(input: AddCardInput): void {
    if (!this.canEditEvents()) {
      return;
    }

    this.updateSide(input.side, (currentSide) => {
      const player = currentSide.club.players.find((candidate) => candidate.id === input.playerId);
      if (!player) {
        return currentSide;
      }

      if (player.disciplineStatus !== 'active') {
        return currentSide;
      }

      const existingYellowCards = this.countPlayerYellowCards(currentSide, player.id);
      const secondYellow = input.cardType === 'yellow' && existingYellowCards >= 1;
      const nextYellowCards = existingYellowCards + (input.cardType === 'yellow' ? 1 : 0);
      const nextStatus: PlayerDisciplineStatus = secondYellow || input.cardType === 'red'
        ? 'sent_off'
        : 'active';

      const nextSide = {
        ...currentSide,
        cards: [
          ...currentSide.cards,
          {
            id: `${input.side}-card-${currentSide.cards.length + 1}`,
            type: 'card' as const,
            side: input.side,
            minute: input.minute,
            createdAt: new Date().toISOString(),
            summary: secondYellow
              ? `Second yellow card for ${player.displayName}`
              : `${input.cardType} card for ${player.displayName}`,
            cardType: secondYellow ? 'red' : input.cardType,
            reason: secondYellow ? 'second-yellow' : 'direct',
            playerId: player.id,
            playerName: player.displayName,
          } as const,
        ],
      };

      return this.updatePlayerDiscipline(nextSide, player.id, {
        disciplineStatus: nextStatus,
        yellowCards: nextYellowCards,
      });
    });

    this.recordHistorySnapshot();
  }

  removeCard(side: MatchSide, cardId: string): void {
    this.updateSide(side, (currentSide) => {
      const card = currentSide.cards.find((candidate) => candidate.id === cardId);

      if (!card) {
        return currentSide;
      }

      const nextSide = {
        ...currentSide,
        cards: currentSide.cards.filter((candidate) => candidate.id !== cardId),
      };

      return this.syncPlayerDiscipline(nextSide, card.playerId);
    });

    this.recordHistorySnapshot();
  }

  addSubstitution(input: AddSubstitutionInput): void {
    if (!this.canEditEvents()) {
      return;
    }

    const scheduledMinute = Math.max(input.minute, this.currentMinute());
    const sideState = this.match()[input.side];
    const playerOut = sideState.activePlayers.find((player) => player.id === input.playerOutId);
    const playerIn = sideState.benchPlayers.find((player) => player.id === input.playerInId);

    if (
      !playerOut ||
      !playerIn ||
      playerOut.disciplineStatus !== 'active' ||
      playerIn.disciplineStatus !== 'active'
    ) {
      return;
    }

    if (scheduledMinute > this.currentMinute()) {
      const pendingId = `${input.side}-pending-sub-${Date.now()}-${this.pendingSubstitutions().length + 1}`;

      this.pendingSubstitutions.update((current) => [
        ...current,
        {
          id: pendingId,
          side: input.side,
          minute: scheduledMinute,
          playerOutId: playerOut.id,
          playerOutName: playerOut.displayName,
          playerInId: playerIn.id,
          playerInName: playerIn.displayName,
        },
      ]);
      return;
    }

    this.commitSubstitution({
      id: `${input.side}-sub-${sideState.substitutions.length + 1}`,
      side: input.side,
      minute: scheduledMinute,
      playerOutId: playerOut.id,
      playerOutName: playerOut.displayName,
      playerInId: playerIn.id,
      playerInName: playerIn.displayName,
    });

    this.recordHistorySnapshot();
  }

  removeSubstitution(side: MatchSide, substitutionId: string): void {
    const sideState = this.match()[side];
    const committed = sideState.substitutions.find((substitution) => substitution.id === substitutionId);

    this.pendingSubstitutions.update((pending) =>
      pending.filter(
        (substitution) => !(substitution.side === side && substitution.id === substitutionId),
      ),
    );

    this.updateSide(side, (currentSide) => {
      const filtered = currentSide.substitutions.filter((substitution) => substitution.id !== substitutionId);

      if (!committed) {
        return {
          ...currentSide,
          substitutions: filtered,
        };
      }

      const playerOut = currentSide.club.players.find((player) => player.id === committed.playerOutId);
      const playerIn = currentSide.club.players.find((player) => player.id === committed.playerInId);

      if (!playerOut || !playerIn) {
        return {
          ...currentSide,
          substitutions: filtered,
        };
      }

      const nextSide = {
        ...currentSide,
        activePlayers: currentSide.activePlayers
          .filter((player) => player.id !== playerIn.id)
          .concat(playerOut)
          .sort((a, b) => a.squadNumber - b.squadNumber),
        benchPlayers: currentSide.benchPlayers
          .filter((player) => player.id !== playerOut.id)
          .concat(playerIn)
          .sort((a, b) => a.squadNumber - b.squadNumber),
        substitutions: filtered,
      };

      const nextPlayerStatus: PlayerDisciplineStatus = this.hasRedCard(nextSide, playerOut.id)
        ? 'sent_off'
        : 'active';

      return this.updatePlayerDiscipline(
        this.updatePlayerDiscipline(nextSide, playerOut.id, {
          disciplineStatus: nextPlayerStatus,
          yellowCards: this.countPlayerYellowCards(nextSide, playerOut.id),
        }),
        playerIn.id,
        {
          disciplineStatus: this.hasRedCard(nextSide, playerIn.id) ? 'sent_off' : 'active',
          yellowCards: this.countPlayerYellowCards(nextSide, playerIn.id),
        },
      );
    });

    this.recordHistorySnapshot();
  }

  updateStat(side: MatchSide, stat: StatKey, delta: number): void {
    if (!this.canEditEvents()) {
      return;
    }

    if (stat === 'possession') {
      const oppositeSide: MatchSide = side === 'home' ? 'away' : 'home';

      this.match.update((state) => {
        const currentValue = state[side].stats.possession;
        const nextValue = Math.min(100, Math.max(0, currentValue + delta));

        return {
          ...state,
          [side]: {
            ...state[side],
            stats: {
              ...state[side].stats,
              possession: nextValue,
            },
          },
          [oppositeSide]: {
            ...state[oppositeSide],
            stats: {
              ...state[oppositeSide].stats,
              possession: 100 - nextValue,
            },
          },
        };
      });
      this.recordHistorySnapshot();
      return;
    }

    if (stat === 'goals') {
      const currentState = this.match();
      const currentValue = currentState[side].stats.goals;
      const nextValue = Math.max(0, currentValue + delta);

      if (nextValue === currentValue) {
        return;
      }

      this.updateSide(side, (currentSide) => ({
        ...currentSide,
        stats: {
          ...currentSide.stats,
          goals: nextValue,
        },
      }));

      if (delta > 0) {
        const homeScore = side === 'home' ? nextValue : currentState.home.stats.goals;
        const awayScore = side === 'away' ? nextValue : currentState.away.stats.goals;

        this.goalEvents.update((current) => [
          ...current,
          {
            id: `${side}-goal-${Date.now()}-${current.length + 1}`,
            side,
            minute: this.currentMinute(),
            scoreLine: `${homeScore} - ${awayScore}`,
            createdAt: new Date().toISOString(),
          },
        ]);
        this.recordHistorySnapshot();
        return;
      }

      this.goalEvents.update((current) => {
        const next = current.slice();
        const lastIndex = [...next].reverse().findIndex((event) => event.side === side);
        if (lastIndex < 0) {
          return current;
        }

        const removeIndex = next.length - 1 - lastIndex;
        next.splice(removeIndex, 1);
        return next;
      });
      this.recordHistorySnapshot();
      return;
    }

    this.updateSide(side, (currentSide) => ({
      ...currentSide,
      stats: {
        ...currentSide.stats,
        [stat]: Math.max(0, currentSide.stats[stat] + delta),
      },
    }));

    this.recordHistorySnapshot();
  }

  seekTimer(totalSeconds: number): void {
    const targetSeconds = Math.min(Math.max(0, Math.floor(totalSeconds)), 90 * 60);
    const currentSeconds = this.elapsedSeconds();

    if (targetSeconds === currentSeconds) {
      return;
    }

    const history = this.history();
    const timing = this.timingForElapsedSeconds(targetSeconds);

    if (targetSeconds <= currentSeconds && history.length) {
      let historyIndex = 0;
      for (let index = history.length - 1; index >= 0; index -= 1) {
        if (history[index].elapsedSeconds <= targetSeconds) {
          historyIndex = index;
          break;
        }
      }

      const snapshot = history[historyIndex];
      this.restoreSnapshot(snapshot);
      this.elapsedSeconds.set(targetSeconds);
      this.match.update((state) => ({
        ...state,
        minute: Math.floor(targetSeconds / 60),
        phase: timing.phase,
        status: timing.status,
      }));
      this.running.set(timing.status === 'live' ? this.running() : false);
      this.pruneHistoryAfterIndex(historyIndex);
      this.recordHistorySnapshot();
      return;
    }

    this.elapsedSeconds.set(targetSeconds);
    this.match.update((state) => ({
      ...state,
      minute: Math.floor(targetSeconds / 60),
      phase: timing.phase,
      status: timing.status,
    }));
    this.running.set(timing.status === 'live' ? this.running() : false);
    this.recordHistorySnapshot();
  }

  private updateSide(side: MatchSide, updater: (sideState: MatchSideState) => MatchSideState): void {
    this.match.update((state) => ({
      ...state,
      [side]: updater(state[side]),
    }));
  }

  private updatePlayerDiscipline(
    sideState: MatchSideState,
    playerId: string,
    discipline: Pick<Player, 'disciplineStatus' | 'yellowCards'>,
  ): MatchSideState {
    const updatePlayers = (players: readonly Player[]): readonly Player[] =>
      players.map((player) => (player.id === playerId ? { ...player, ...discipline } : player));

    return {
      ...sideState,
      club: {
        ...sideState.club,
        players: updatePlayers(sideState.club.players),
      },
      activePlayers: updatePlayers(sideState.activePlayers),
      benchPlayers: updatePlayers(sideState.benchPlayers),
    };
  }

  private countPlayerYellowCards(sideState: MatchSideState, playerId: string): number {
    return sideState.cards.reduce((count, card) => {
      if (card.playerId !== playerId) {
        return count;
      }

      if (card.cardType === 'yellow') {
        return count + 1;
      }

      return count + (card.reason === 'second-yellow' ? 1 : 0);
    }, 0);
  }

  private hasRedCard(sideState: MatchSideState, playerId: string): boolean {
    return sideState.cards.some((card) => card.playerId === playerId && card.cardType === 'red');
  }

  private syncPlayerDiscipline(sideState: MatchSideState, playerId: string): MatchSideState {
    const player = sideState.club.players.find((candidate) => candidate.id === playerId);

    if (!player) {
      return sideState;
    }

    const yellowCards = this.countPlayerYellowCards(sideState, playerId);
    const hasRed = this.hasRedCard(sideState, playerId);
    const nextStatus: PlayerDisciplineStatus = hasRed
      ? 'sent_off'
      : player.disciplineStatus === 'subbed_out'
        ? 'subbed_out'
        : 'active';

    return this.updatePlayerDiscipline(sideState, playerId, {
      disciplineStatus: nextStatus,
      yellowCards,
    });
  }

  private canEditEvents(): boolean {
    return this.match().status === 'live';
  }

  private timingForElapsedSeconds(totalSeconds: number): { phase: MatchPhase; status: MatchStatus } {
    const normalizedSeconds = Math.floor(Math.max(0, totalSeconds));

    if (normalizedSeconds >= 90 * 60) {
      return { phase: 'full_time', status: 'full_time' };
    }

    if (normalizedSeconds === 45 * 60) {
      return { phase: 'halftime', status: 'halftime' };
    }

    if (normalizedSeconds < 45 * 60) {
      return { phase: 'first_half', status: 'live' };
    }

    return { phase: 'second_half', status: 'live' };
  }

  private seedHistory(): void {
    this.history.set([this.captureSnapshot()]);
    this.historyIndex.set(0);
  }

  private captureSnapshot(): MatchConsoleSnapshot {
    return {
      match: structuredClone(this.match()),
      elapsedSeconds: this.elapsedSeconds(),
      running: this.running(),
      pendingSubstitutions: structuredClone(this.pendingSubstitutions()),
      goalEvents: structuredClone(this.goalEvents()),
      phaseEvents: structuredClone(this.phaseEvents()),
    };
  }

  private restoreSnapshot(snapshot: MatchConsoleSnapshot): void {
    this.match.set(structuredClone(snapshot.match));
    this.elapsedSeconds.set(snapshot.elapsedSeconds);
    this.running.set(snapshot.running);
    this.pendingSubstitutions.set(structuredClone(snapshot.pendingSubstitutions));
    this.goalEvents.set(structuredClone(snapshot.goalEvents));
    this.phaseEvents.set(structuredClone(snapshot.phaseEvents));
  }

  private pruneHistoryAfterIndex(index: number): void {
    const nextHistory = this.history().slice(0, index + 1);
    this.history.set(nextHistory);
    this.historyIndex.set(Math.max(0, nextHistory.length - 1));
  }

  private recordHistorySnapshot(): void {
    const nextHistory = this.history().slice(0, this.historyIndex() + 1);
    nextHistory.push(this.captureSnapshot());
    this.history.set(nextHistory);
    this.historyIndex.set(nextHistory.length - 1);
  }

  private toBoardView(
    side: MatchSideState,
    opponent: MatchSideState,
    sideKey: MatchSide,
  ): TeamBoardView {
    const fieldPlayers = side.activePlayers
      .slice()
      .sort((a, b) => a.squadNumber - b.squadNumber)
      .map((player) => ({
        id: player.id,
        jerseyNumber: player.squadNumber,
        displayName: player.displayName,
        position: player.position,
        status: player.disciplineStatus,
        yellowCards: player.yellowCards,
      }));

    const benchPlayers = side.benchPlayers
      .slice()
      .sort((a, b) => a.squadNumber - b.squadNumber)
      .map((player) => ({
        id: player.id,
        jerseyNumber: player.squadNumber,
        displayName: player.displayName,
        position: player.position,
        status: player.disciplineStatus,
        yellowCards: player.yellowCards,
      }));

    return {
      side: sideKey,
      crestText: side.club.crestText,
      sideLabel: sideKey === 'home' ? 'Home' : 'Away',
      clubName: side.club.name,
      score: side.stats.goals,
      opponentScore: opponent.stats.goals,
      roster: [...fieldPlayers, ...benchPlayers],
      cards: side.cards.map((card) => ({
        id: card.id,
        left: card.cardType === 'yellow' ? 'Yellow' : 'Red',
        middle: `#${side.club.players.find((player) => player.id === card.playerId)?.squadNumber ?? '?'}`,
        right: `${card.minute}'`,
      })),
      substitutions: side.substitutions
        .map((substitution) => ({
          id: substitution.id,
          left: `Out #${side.club.players.find((player) => player.id === substitution.playerOutId)?.squadNumber ?? '?'}`,
          middle: `In #${side.club.players.find((player) => player.id === substitution.playerInId)?.squadNumber ?? '?'}`,
          right: `${substitution.minute}'`,
        }))
        .concat(
          this.pendingSubstitutions()
            .filter((substitution) => substitution.side === sideKey)
            .sort((left, right) => left.minute - right.minute)
            .map((substitution) => ({
              id: substitution.id,
              left: `Out #${side.club.players.find((player) => player.id === substitution.playerOutId)?.squadNumber ?? '?'}`,
              middle: `In #${side.club.players.find((player) => player.id === substitution.playerInId)?.squadNumber ?? '?'}`,
              right: `Queued ${substitution.minute}'`,
            })),
        ),
      fieldPlayers,
      benchPlayers,
      stats: [
        { key: 'goals', label: 'Goals', value: side.stats.goals },
        { key: 'shotsOnTarget', label: 'Shots On Target', value: side.stats.shotsOnTarget },
        { key: 'shotsOffTarget', label: 'Shots Off Target', value: side.stats.shotsOffTarget },
        { key: 'freeKicks', label: 'Free Kicks', value: side.stats.freeKicks },
        { key: 'saves', label: 'Saves', value: side.stats.saves },
        { key: 'corners', label: 'Corners', value: side.stats.corners },
        { key: 'fouls', label: 'Fouls', value: side.stats.fouls },
        { key: 'possession', label: 'Possession', value: side.stats.possession, unit: '%', step: 1 },
      ],
    };
  }

  private buildTimeline(): readonly TimelineEventView[] {
    const events = [
      ...this.phaseEvents(),
      ...this.goalEvents().map((goalEvent) => ({
        id: goalEvent.id,
        minute: goalEvent.minute,
        side: goalEvent.side,
        sideLabel: goalEvent.side === 'home' ? 'Home' : 'Away',
        period: periodForMinute(goalEvent.minute),
        kind: 'goal' as const,
        title: 'Goal',
        detail: goalEvent.scoreLine,
        createdAt: goalEvent.createdAt,
      })),
      ...this.match().home.cards.map((card) => ({
        id: card.id,
        minute: card.minute,
        side: 'home' as const,
        sideLabel: 'Home',
        period: periodForMinute(card.minute),
        kind: 'card' as const,
        cardType: card.cardType,
        title: card.cardType === 'yellow' ? 'Yellow Card' : 'Red Card',
        detail: card.playerName,
        createdAt: card.createdAt,
      })),
      ...this.match().away.cards.map((card) => ({
        id: card.id,
        minute: card.minute,
        side: 'away' as const,
        sideLabel: 'Away',
        period: periodForMinute(card.minute),
        kind: 'card' as const,
        cardType: card.cardType,
        title: card.cardType === 'yellow' ? 'Yellow Card' : 'Red Card',
        detail: card.playerName,
        createdAt: card.createdAt,
      })),
      ...this.match().home.substitutions.map((substitution) => ({
        id: substitution.id,
        minute: substitution.minute,
        side: 'home' as const,
        sideLabel: 'Home',
        period: periodForMinute(substitution.minute),
        kind: 'substitution' as const,
        title: 'Substitution',
        detail: `${substitution.playerOutName} -> ${substitution.playerInName}`,
        playerOutName: substitution.playerOutName,
        playerInName: substitution.playerInName,
        createdAt: substitution.createdAt,
      })),
      ...this.match().away.substitutions.map((substitution) => ({
        id: substitution.id,
        minute: substitution.minute,
        side: 'away' as const,
        sideLabel: 'Away',
        period: periodForMinute(substitution.minute),
        kind: 'substitution' as const,
        title: 'Substitution',
        detail: `${substitution.playerOutName} -> ${substitution.playerInName}`,
        playerOutName: substitution.playerOutName,
        playerInName: substitution.playerInName,
        createdAt: substitution.createdAt,
      })),
    ] satisfies readonly TimelineEventView[];

    return events.sort((left, right) => {
      if (right.minute !== left.minute) {
        return right.minute - left.minute;
      }

      return right.createdAt.localeCompare(left.createdAt);
    });
  }

  private recordPhaseEvent(title: string, minute: number, period: MatchPeriodLabel): void {
    this.phaseEvents.update((current) => [
      ...current,
      {
        id: `phase-${period}-${Date.now()}-${current.length + 1}`,
        minute,
        sideLabel: '',
        period,
        kind: 'phase',
        title,
        detail: title,
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  private runPendingSubstitutions(currentMinute: number): void {
    const dueSubstitutions = this.pendingSubstitutions().filter(
      (substitution) => substitution.minute <= currentMinute,
    );

    if (!dueSubstitutions.length) {
      return;
    }

    this.pendingSubstitutions.update((pending) =>
      pending.filter((substitution) => substitution.minute > currentMinute),
    );

    for (const substitution of dueSubstitutions.sort((left, right) => left.minute - right.minute)) {
      this.commitSubstitution({
        ...substitution,
        id: `${substitution.side}-sub-${this.match()[substitution.side].substitutions.length + 1}`,
      });
    }
  }

  private commitSubstitution(substitution: PendingSubstitution): void {
    this.updateSide(substitution.side, (currentSide) => {
      const playerOut = currentSide.activePlayers.find(
        (player) => player.id === substitution.playerOutId,
      );
      const playerIn = currentSide.benchPlayers.find(
        (player) => player.id === substitution.playerInId,
      );

      if (!playerOut || !playerIn) {
        return currentSide;
      }

      const substitutionEvent = {
        id: substitution.id,
        type: 'substitution',
        side: substitution.side,
        minute: substitution.minute,
        createdAt: new Date().toISOString(),
        summary: `${substitution.playerOutName} out, ${substitution.playerInName} in`,
        playerOutId: substitution.playerOutId,
        playerOutName: substitution.playerOutName,
        playerInId: substitution.playerInId,
        playerInName: substitution.playerInName,
      } as const satisfies SubstitutionEvent;

      const nextSide = {
        ...currentSide,
        activePlayers: currentSide.activePlayers
          .filter((player) => player.id !== playerOut.id)
          .concat(playerIn)
          .sort((a, b) => a.squadNumber - b.squadNumber),
        benchPlayers: currentSide.benchPlayers
          .filter((player) => player.id !== playerIn.id)
          .concat(playerOut)
          .sort((a, b) => a.squadNumber - b.squadNumber),
        substitutions: [...currentSide.substitutions, substitutionEvent],
      };

      return this.updatePlayerDiscipline(
        this.updatePlayerDiscipline(nextSide, playerOut.id, {
          disciplineStatus: 'subbed_out',
          yellowCards: this.countPlayerYellowCards(nextSide, playerOut.id),
        }),
        playerIn.id,
        {
          disciplineStatus: this.hasRedCard(nextSide, playerIn.id) ? 'sent_off' : 'active',
          yellowCards: this.countPlayerYellowCards(nextSide, playerIn.id),
        },
      );
    });
  }
}
