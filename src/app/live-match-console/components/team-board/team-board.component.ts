import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';

import { MatchSide } from '../../models/match-side.type';
import {
  StatKey,
  TeamBoardView,
} from '../../services/match-console-state.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-team-board',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './team-board.component.html',
  styleUrl: './team-board.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamBoardComponent {
  readonly board = input.required<TeamBoardView>();
  readonly isMatchLive = input(false);
  readonly fieldCount = computed(
    () => this.board().fieldPlayers.filter((player) => player.status === 'active').length,
  );
  readonly readySubCount = computed(
    () => this.board().benchPlayers.filter((player) => player.status === 'active').length,
  );

  readonly removeCard = output<{ side: MatchSide; cardId: string }>();
  readonly removeSubstitution = output<{
    side: MatchSide;
    substitutionId: string;
  }>();
  readonly adjustStat = output<{
    side: MatchSide;
    stat: StatKey;
    delta: number;
  }>();

  protected onRemoveCard(cardId: string): void {
    if (!this.isMatchLive()) {
      return;
    }

    this.removeCard.emit({ side: this.board().side, cardId });
  }

  protected hasCards(): boolean {
    return this.board().cards.length > 0;
  }

  protected hasSubstitutions(): boolean {
    return this.board().substitutions.length > 0;
  }

  protected onRemoveSubstitution(substitutionId: string): void {
    if (!this.isMatchLive()) {
      return;
    }

    this.removeSubstitution.emit({ side: this.board().side, substitutionId });
  }

  protected onAdjustStat(stat: StatKey, delta: number): void {
    if (!this.isMatchLive()) {
      return;
    }

    this.adjustStat.emit({ side: this.board().side, stat, delta });
  }
}
