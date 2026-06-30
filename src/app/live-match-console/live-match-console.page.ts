import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  ViewChild,
  ViewChildren,
  QueryList,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { RosterRailComponent } from './components/roster-rail/roster-rail.component';
import { MatchSummaryPanelComponent } from './components/match-summary-panel/match-summary-panel.component';
import { PlayerActionKind } from './models/player-action-kind.type';
import { MatchSummaryView } from './models/match-summary.model';
import { MatchSide } from './models/match-side.type';
import { RosterPlayerSelection } from './models/roster-player-selection.model';
import {
  AddCardInput,
  AddSubstitutionInput,
  MatchConsoleStateService,
  StatKey,
  TeamRosterView,
} from './services/match-console-state.service';
import { ParticipantSelectionService } from './services/participant-selection.service';
import { TimerService } from './services/timer.service';
import { TranslatePipe } from '../shared/i18n/translate.pipe';
type SummaryTab = 'summary' | 'logger';

interface PendingPlayerAction {
  readonly side: MatchSide;
  readonly kind: PlayerActionKind;
  readonly playerId: string;
  readonly playerName: string;
  readonly jerseyNumber: number;
}

interface ActionFeedback {
  readonly message: string;
}

@Component({
  selector: 'app-live-match-console-page',
  standalone: true,
  providers: [TimerService],
  imports: [CdkTrapFocus, MatchSummaryPanelComponent, RosterRailComponent, TranslatePipe],
  templateUrl: './live-match-console.page.html',
  styleUrl: './live-match-console.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveMatchConsolePage {
  protected readonly state = inject(MatchConsoleStateService);
  protected readonly setup = inject(ParticipantSelectionService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly timer = inject(TimerService);
  protected readonly canEditEvents = computed(() => this.state.currentStatus() === 'live');
  protected readonly summaryTab = signal<SummaryTab>('summary');
  protected readonly useRosterDrawer = signal(false);
  protected readonly activeRosterDrawerSide = signal<MatchSide | null>(null);
  protected readonly selectedRosterPlayer = signal<RosterPlayerSelection | null>(null);
  protected readonly pendingPlayerAction = signal<PendingPlayerAction | null>(null);
  protected readonly selectedCounterpartPlayerId = signal('');
  protected readonly selectedCounterpartDropdownOpen = signal(false);
  protected readonly actionFeedback = signal<ActionFeedback | null>(null);
  protected readonly actionDialogTitleId = 'player-action-modal-title';
  protected readonly actionDialogBodyId = 'player-action-modal-body';
  protected readonly actionCounterpartListId = 'player-action-counterpart-list';
  @ViewChild('counterpartTrigger') private counterpartTrigger?: ElementRef<HTMLButtonElement>;
  @ViewChild('timerMinutesInput') private timerMinutesInput?: ElementRef<HTMLInputElement>;
  @ViewChildren('counterpartOption') private counterpartOptions?: QueryList<ElementRef<HTMLButtonElement>>;
  protected timerEditorOpen = false;
  protected timerEditMinutes = 0;
  protected timerEditSeconds = 0;
  protected readonly timerEditMinuteMax = 90;
  private actionFeedbackTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly actionCounterpartPlayers = computed(() => {
    const action = this.pendingPlayerAction();
    if (!action) {
      return [];
    }

    const board = action.side === 'home' ? this.state.homeBoard() : this.state.awayBoard();
    if (action.kind === 'sub-out') {
      return board.benchPlayers.filter((player) => player.status === 'active');
    }

    if (action.kind === 'sub-in') {
      return board.fieldPlayers.filter((player) => player.status === 'active');
    }

    return [];
  });
  protected readonly summary = computed<MatchSummaryView>(() => {
    const league = this.setup.selectedLeague();
    const match = this.state.matchState();

    return {
      leagueName: league?.name ?? 'Match Summary',
      leagueCountry: league?.country ?? 'Competition',
      season: league?.season ?? 'Season',
      minute: this.state.currentMinute(),
      matchPhaseLabel: this.state.matchPhaseLabel(),
      matchStatusLabel: this.state.matchStatusLabel(),
      homeClub: match.home.club,
      awayClub: match.away.club,
      homeScore: this.state.homeBoard().score,
      awayScore: this.state.awayBoard().score,
    };
  });

  constructor() {
    this.state.loadMatch(this.setup.createMatchState());
    this.syncRosterDrawerMode();
    this.destroyRef.onDestroy(() => {
      this.clearActionFeedbackTimer();
    });
  }

  private syncRosterDrawerMode(): void {
    this.breakpointObserver
      .observe('(max-width: 1270px)')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        this.useRosterDrawer.set(state.matches);

        if (!state.matches) {
          this.closeRosterDrawer();
        }
      });
  }

  protected startTimer(): void {
    this.timerEditorOpen = false;
    this.timer.start();
  }

  protected pauseTimer(): void {
    this.timerEditorOpen = false;
    this.timer.pause();
  }

  protected startSecondHalf(): void {
    this.timerEditorOpen = false;
    this.startTimer();
  }

  protected startFirstHalf(): void {
    this.timerEditorOpen = false;
    this.startTimer();
  }

  protected openTimerEditor(): void {
    if (this.state.currentStatus() !== 'live') {
      return;
    }

    const totalSeconds = Math.min(this.state.currentElapsedSeconds(), this.timerEditMinuteMax * 60);
    this.timerEditMinutes = Math.floor(totalSeconds / 60);
    this.timerEditSeconds = totalSeconds % 60;
    this.timerEditorOpen = true;

    setTimeout(() => {
      this.timerMinutesInput?.nativeElement.focus();
      this.timerMinutesInput?.nativeElement.select();
    });
  }

  protected cancelTimerEdit(): void {
    this.timerEditorOpen = false;
  }

  protected canApplyTimerEdit(): boolean {
    return this.state.currentStatus() === 'live';
  }

  protected onTimerEditMinutesInput(event: Event): void {
    const value = this.readTimerEditInputValue(event);
    if (Number.isFinite(value)) {
      this.timerEditMinutes = this.clampTimerEditValue(value, 0, this.timerEditMinuteMax);
    }
  }

  protected onTimerEditSecondsInput(event: Event): void {
    const value = this.readTimerEditInputValue(event);
    if (Number.isFinite(value)) {
      this.timerEditSeconds = this.clampTimerEditValue(value, 0, 59);
    }
  }

  private readTimerEditInputValue(event: Event): number {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return Number.NaN;
    }

    return target.valueAsNumber;
  }

  private timerEditTargetSeconds(): number {
    const minutes = this.clampTimerEditValue(this.timerEditMinutes, 0, this.timerEditMinuteMax);
    const seconds = this.clampTimerEditValue(this.timerEditSeconds, 0, 59);

    return Math.min(minutes * 60 + seconds, this.timerEditMinuteMax * 60);
  }

  private clampTimerEditValue(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) {
      return min;
    }

    return Math.min(max, Math.max(min, Math.floor(value)));
  }

  protected applyTimerEdit(): void {
    if (!this.canApplyTimerEdit()) {
      return;
    }

    this.state.seekTimer(this.timerEditTargetSeconds());
    this.timerEditorOpen = false;
  }

  protected selectRosterPlayer(side: MatchSide, player: TeamRosterView): void {
    const selected = this.selectedRosterPlayer();
    if (selected?.side === side && selected.playerId === player.id) {
      this.selectedRosterPlayer.set(null);
      return;
    }

    this.selectedRosterPlayer.set({
      side,
      playerId: player.id,
    });
  }

  protected clearRosterSelection(): void {
    this.selectedRosterPlayer.set(null);

    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      activeElement.blur();
    }
  }

  protected addCard(input: AddCardInput): void {
    this.state.addCard(input);
  }

  protected removeCard(side: MatchSide, cardId: string): void {
    this.state.removeCard(side, cardId);
  }

  protected addSubstitution(input: AddSubstitutionInput): void {
    this.state.addSubstitution(input);
  }

  protected removeSubstitution(side: MatchSide, substitutionId: string): void {
    this.state.removeSubstitution(side, substitutionId);
  }

  protected adjustStatByKey(side: MatchSide, stat: StatKey, delta: number): void {
    this.state.updateStat(side, stat, delta);
  }

  protected openRosterDrawer(side: MatchSide): void {
    if (!this.useRosterDrawer()) {
      return;
    }

    this.activeRosterDrawerSide.set(side);
    this.selectedRosterPlayer.set(null);
  }

  protected closeRosterDrawer(): void {
    this.activeRosterDrawerSide.set(null);
    this.clearRosterSelection();
  }

  protected isRosterDrawerOpen(side: MatchSide): boolean {
    return this.activeRosterDrawerSide() === side;
  }

  protected openPlayerAction(
    kind: PlayerActionKind,
    side: MatchSide,
    player: TeamRosterView,
  ): void {
    const board = side === 'home' ? this.state.homeBoard() : this.state.awayBoard();

    this.pendingPlayerAction.set({
      kind,
      side,
      playerId: player.id,
      playerName: player.displayName,
      jerseyNumber: player.jerseyNumber,
    });
    this.selectedCounterpartDropdownOpen.set(false);
    this.selectedCounterpartPlayerId.set('');

    if (kind === 'sub-out') {
      this.selectedCounterpartPlayerId.set(
        board.benchPlayers.find((player) => player.status === 'active')?.id ?? '',
      );
      return;
    }

    if (kind === 'sub-in') {
      this.selectedCounterpartPlayerId.set(
        board.fieldPlayers.find((player) => player.status === 'active')?.id ?? '',
      );
      return;
    }
  }

  protected closePlayerAction(): void {
    this.pendingPlayerAction.set(null);
    this.selectedCounterpartPlayerId.set('');
    this.selectedCounterpartDropdownOpen.set(false);
    this.selectedRosterPlayer.set(null);
    this.restoreActionTriggerFocus();
  }

  protected getActionDialogTitle(): string {
    const action = this.pendingPlayerAction();
    if (!action) {
      return '';
    }

    switch (action.kind) {
      case 'card-yellow':
        return 'Add Yellow Card';
      case 'card-red':
        return 'Add Red Card';
      case 'sub-out':
        return 'Confirm Substitution Out';
      case 'sub-in':
        return 'Confirm Substitution In';
    }

    return '';
  }

  protected getActionDialogBody(): string {
    const action = this.pendingPlayerAction();
    if (!action) {
      return '';
    }

    const minute = this.state.currentMinute();

    switch (action.kind) {
      case 'card-yellow':
        return `Add a yellow card for ${action.playerName} (#${action.jerseyNumber}) at ${minute}'?`;
      case 'card-red':
        return `Add a red card for ${action.playerName} (#${action.jerseyNumber}) at ${minute}'?`;
      case 'sub-out':
        return `Select the player coming on for ${action.playerName} (#${action.jerseyNumber}) at ${minute}'.`;
      case 'sub-in':
        return `Select the player going off for ${action.playerName} (#${action.jerseyNumber}) at ${minute}'.`;
    }

    return '';
  }

  protected confirmPlayerAction(): void {
    const action = this.pendingPlayerAction();
    if (!action || !this.canEditEvents()) {
      return;
    }

    const minute = this.state.currentMinute();

    if (action.kind === 'card-yellow' || action.kind === 'card-red') {
      this.state.addCard({
        side: action.side,
        playerId: action.playerId,
        minute,
        cardType: action.kind === 'card-yellow' ? 'yellow' : 'red',
      } satisfies AddCardInput);
      this.showActionFeedback(`${this.getRecordedActionLabel(action.kind)} recorded for ${action.playerName}.`);
      this.closePlayerAction();
      this.closeRosterDrawer();
      this.summaryTab.set('summary');
      return;
    }

    const counterpartId = this.selectedCounterpartPlayerId();
    if (!counterpartId) {
      return;
    }

    if (action.kind === 'sub-out') {
      this.state.addSubstitution({
        side: action.side,
        playerOutId: action.playerId,
        playerInId: counterpartId,
        minute,
      } satisfies AddSubstitutionInput);
    } else {
      this.state.addSubstitution({
        side: action.side,
        playerOutId: counterpartId,
        playerInId: action.playerId,
        minute,
      } satisfies AddSubstitutionInput);
    }

    this.showActionFeedback(
      `Substitution recorded for ${action.playerName}.`,
    );
    this.closePlayerAction();
    this.closeRosterDrawer();
    this.summaryTab.set('summary');
  }

  protected toggleActionCounterpartDropdown(event?: MouseEvent): void {
    if (!this.pendingPlayerAction()) {
      return;
    }

    if (event?.detail === 0) {
      return;
    }

    this.selectedCounterpartDropdownOpen.update((open) => !open);
  }

  protected onActionCounterpartTriggerKeydown(event: KeyboardEvent): void {
    if (!this.pendingPlayerAction()) {
      return;
    }

    const players = this.actionCounterpartPlayers();
    if (!players.length) {
      return;
    }

    const currentIndex = this.getSelectedCounterpartIndex();

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.openActionCounterpartDropdown();
        this.focusActionCounterpartOption(currentIndex < 0 ? 0 : Math.min(currentIndex + 1, players.length - 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.openActionCounterpartDropdown();
        this.focusActionCounterpartOption(currentIndex < 0 ? players.length - 1 : Math.max(currentIndex - 1, 0));
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (this.selectedCounterpartDropdownOpen()) {
          this.closeActionCounterpartDropdown(true);
        } else {
          this.openActionCounterpartDropdown();
          this.focusActionCounterpartOption(currentIndex < 0 ? 0 : currentIndex);
        }
        break;
      case 'Escape':
        if (this.selectedCounterpartDropdownOpen()) {
          event.preventDefault();
          this.closeActionCounterpartDropdown(true);
        }
        break;
      default:
        break;
    }
  }

  protected onActionCounterpartOptionKeydown(event: KeyboardEvent, index: number): void {
    const players = this.actionCounterpartPlayers();
    if (!players.length) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.focusActionCounterpartOption(Math.min(index + 1, players.length - 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.focusActionCounterpartOption(Math.max(index - 1, 0));
        break;
      case 'Home':
        event.preventDefault();
        this.focusActionCounterpartOption(0);
        break;
      case 'End':
        event.preventDefault();
        this.focusActionCounterpartOption(players.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.selectActionCounterpartPlayer(players[index]?.id ?? '');
        break;
      case 'Escape':
        event.preventDefault();
        this.closeActionCounterpartDropdown(true);
        break;
      default:
        break;
    }
  }

  protected selectActionCounterpartPlayer(playerId: string): void {
    this.selectedCounterpartPlayerId.set(playerId);
    this.closeActionCounterpartDropdown(true);
  }

  protected getActionCounterpartPlayerLabel(): string {
    const selectedId = this.selectedCounterpartPlayerId();
    const player = this.actionCounterpartPlayers().find((candidate) => candidate.id === selectedId);
    if (!player) {
      return 'Select player';
    }

    return `#${player.jerseyNumber} ${player.displayName}`;
  }

  protected getRecordedActionLabel(kind: PendingPlayerAction['kind']): string {
    switch (kind) {
      case 'card-yellow':
        return 'Yellow card';
      case 'card-red':
        return 'Red card';
      case 'sub-out':
      case 'sub-in':
        return 'Substitution';
    }
  }

  private openActionCounterpartDropdown(): void {
    if (!this.pendingPlayerAction()) {
      return;
    }

    this.selectedCounterpartDropdownOpen.set(true);
  }

  private closeActionCounterpartDropdown(restoreFocus: boolean): void {
    this.selectedCounterpartDropdownOpen.set(false);

    if (restoreFocus) {
      this.focusActionCounterpartTrigger();
    }
  }

  private getSelectedCounterpartIndex(): number {
    const selectedId = this.selectedCounterpartPlayerId();
    return this.actionCounterpartPlayers().findIndex((player) => player.id === selectedId);
  }

  private focusActionCounterpartOption(index: number): void {
    setTimeout(() => {
      const button = this.counterpartOptions?.get(index)?.nativeElement;
      button?.focus();
    });
  }

  private focusActionCounterpartTrigger(): void {
    setTimeout(() => {
      this.counterpartTrigger?.nativeElement.focus();
    });
  }

  private restoreActionTriggerFocus(): void {
    this.focusActionCounterpartTrigger();
  }

  private showActionFeedback(message: string): void {
    this.clearActionFeedbackTimer();
    this.actionFeedback.set({ message });
    this.actionFeedbackTimer = setTimeout(() => {
      this.actionFeedback.set(null);
      this.actionFeedbackTimer = null;
    }, 1800);
  }

  private clearActionFeedbackTimer(): void {
    if (this.actionFeedbackTimer) {
      clearTimeout(this.actionFeedbackTimer);
      this.actionFeedbackTimer = null;
    }
  }
}
