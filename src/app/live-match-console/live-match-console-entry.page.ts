import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { MatchSetupPanelComponent } from './components/match-setup-panel/match-setup-panel.component';
import { MatchConsoleStateService } from './services/match-console-state.service';
import { ParticipantSelectionService } from './services/participant-selection.service';
import { TranslatePipe } from '../shared/i18n/translate.pipe';

@Component({
  selector: 'app-live-match-console-entry-page',
  standalone: true,
  imports: [MatchSetupPanelComponent, TranslatePipe],
  templateUrl: './live-match-console-entry.page.html',
  styleUrl: './live-match-console-entry.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveMatchConsoleEntryPage {
  protected readonly setup = inject(ParticipantSelectionService);
  private readonly state = inject(MatchConsoleStateService);
  private readonly router = inject(Router);

  protected setLeague(leagueId: string): void {
    this.setup.setLeague(leagueId);
  }

  protected setDivision(divisionId: string): void {
    this.setup.setDivision(divisionId);
  }

  protected setHomeClub(clubId: string): void {
    this.setup.setHomeClub(clubId);
  }

  protected setAwayClub(clubId: string): void {
    this.setup.setAwayClub(clubId);
  }

  protected loadSelectedMatch(): void {
    this.state.loadMatch(this.setup.createMatchState());
    void this.router.navigate(['/live-match-console/session']);
  }
}
