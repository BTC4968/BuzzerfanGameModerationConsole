import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { TeamBoardComponent } from '../../components/team-board/team-board.component';
import { MatchSide } from '../../models/match-side.type';
import { MatchSummaryView } from '../../models/match-summary.model';
import {
  TeamBoardView,
  TimelineEventView,
  StatKey,
} from '../../services/match-console-state.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

type SummaryTab = 'summary' | 'logger';

@Component({
  selector: 'app-match-summary-panel',
  standalone: true,
  imports: [TeamBoardComponent, TranslatePipe],
  templateUrl: './match-summary-panel.component.html',
  styleUrl: './match-summary-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchSummaryPanelComponent {
  readonly summary = input.required<MatchSummaryView>();
  readonly events = input.required<readonly TimelineEventView[]>();
  readonly homeBoard = input.required<TeamBoardView>();
  readonly awayBoard = input.required<TeamBoardView>();
  readonly eventsEnabled = input.required<boolean>();

  readonly removeCardChange = output<{ side: MatchSide; cardId: string }>();
  readonly removeSubstitutionChange = output<{ side: MatchSide; substitutionId: string }>();
  readonly adjustStatChange = output<{ side: MatchSide; stat: StatKey; delta: number }>();
  readonly homeTeamClick = output<void>();
  readonly awayTeamClick = output<void>();
  readonly activeTabChange = output<SummaryTab>();

  readonly activeTab = input<SummaryTab>('summary');

  protected readonly summaryEvents = computed(() => this.events());
  protected readonly hasSummaryEvents = computed(() => this.summaryEvents().length > 0);
  protected readonly summaryEventsScrollable = computed(() => this.summaryEvents().length >= 10);
  protected readonly loggerBoards = computed(() => [this.homeBoard(), this.awayBoard()] as const);

  protected selectTab(tab: SummaryTab): void {
    this.activeTabChange.emit(tab);
  }

  protected isActive(tab: SummaryTab): boolean {
    return this.activeTab() === tab;
  }

  protected emitRemoveCard(side: MatchSide, cardId: string): void {
    this.removeCardChange.emit({ side, cardId });
  }

  protected emitRemoveSubstitution(side: MatchSide, substitutionId: string): void {
    this.removeSubstitutionChange.emit({ side, substitutionId });
  }

  protected emitAdjustStat(side: MatchSide, stat: StatKey, delta: number): void {
    this.adjustStatChange.emit({ side, stat, delta });
  }
}
