import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

import { TeamBoardView, TeamRosterView } from '../../services/match-console-state.service';
import { PlayerPositionPipe } from '../../models/player-position.pipe';
import { PlayerActionKind } from '../../models/player-action-kind.type';
import { RosterPlayerSelection } from '../../models/roster-player-selection.model';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-roster-rail',
  standalone: true,
  imports: [PlayerPositionPipe, TranslatePipe],
  templateUrl: './roster-rail.component.html',
  styleUrl: './roster-rail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RosterRailComponent {
  readonly board = input.required<TeamBoardView>();
  readonly selectedPlayer = input<RosterPlayerSelection | null>(null);
  readonly drawerOpen = input(false);
  readonly canEditEvents = input(false);

  readonly playerSelected = output<TeamRosterView>();
  readonly selectionCleared = output<void>();
  readonly playerAction = output<{ kind: PlayerActionKind; player: TeamRosterView }>();

  protected isSelected(playerId: string): boolean {
    const selected = this.selectedPlayer();
    return selected?.side === this.board().side && selected.playerId === playerId;
  }

  protected onPlayerSelect(player: TeamRosterView): void {
    if (player.status !== 'active') {
      return;
    }

    this.playerSelected.emit(player);
  }

  protected onSelectionClear(): void {
    this.selectionCleared.emit();
  }

  protected onPlayerAction(kind: PlayerActionKind, player: TeamRosterView): void {
    if (!this.canEditEvents()) {
      return;
    }

    this.playerAction.emit({ kind, player });
  }
}
