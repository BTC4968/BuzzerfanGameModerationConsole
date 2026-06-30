import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MatchSetupView } from '../../services/participant-selection.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-match-setup-panel',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: './match-setup-panel.component.html',
  styleUrl: './match-setup-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchSetupPanelComponent {
  @Input({ required: true }) setup!: MatchSetupView;

  @Output() readonly leagueChange = new EventEmitter<string>();
  @Output() readonly divisionChange = new EventEmitter<string>();
  @Output() readonly homeClubChange = new EventEmitter<string>();
  @Output() readonly awayClubChange = new EventEmitter<string>();
  @Output() readonly initializeMatch = new EventEmitter<void>();

  protected onLeagueChange(leagueId: string): void {
    this.leagueChange.emit(leagueId);
  }

  protected onDivisionChange(divisionId: string): void {
    this.divisionChange.emit(divisionId);
  }

  protected onHomeClubChange(clubId: string): void {
    this.homeClubChange.emit(clubId);
  }

  protected onAwayClubChange(clubId: string): void {
    this.awayClubChange.emit(clubId);
  }

  protected onInitializeMatch(): void {
    this.initializeMatch.emit();
  }
}
