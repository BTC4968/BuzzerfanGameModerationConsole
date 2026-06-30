import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { KpiTileComponent } from '../../sports/shared/kpi-tile/kpi-tile.component';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { TournamentService } from '../services/tournament.service';

@Component({
  selector: 'app-knockout-page',
  standalone: true,
  imports: [KpiTileComponent, TranslatePipe],
  templateUrl: './knockout.page.html',
  styleUrls: ['../tournament-page.scss', './knockout.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnockoutPage {
  protected readonly tournament = inject(TournamentService);
  protected readonly isLoading = this.tournament.isLoadingBracket;
  protected readonly matches = this.tournament.matches;
  protected readonly rounds = this.tournament.rounds;
  protected readonly groupedRounds = this.tournament.groupedRounds;
  protected readonly topWinner = this.tournament.topWinner;
  protected readonly hasMatches = this.tournament.hasMatches;
}
