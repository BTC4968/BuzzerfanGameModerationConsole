import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { KpiTileComponent } from '../../sports/shared/kpi-tile/kpi-tile.component';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { TournamentService } from '../services/tournament.service';

@Component({
  selector: 'app-group-stage-page',
  standalone: true,
  imports: [KpiTileComponent, TranslatePipe],
  templateUrl: './group-stage.page.html',
  styleUrls: ['../tournament-page.scss', './group-stage.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupStagePage {
  protected readonly tournament = inject(TournamentService);
  protected readonly isLoading = this.tournament.isLoadingGroups;
  protected readonly groups = this.tournament.groups;
  protected readonly totalClubs = this.tournament.totalGroupClubs;
  protected readonly topPoints = this.tournament.topPoints;
  protected readonly totalPoints = this.tournament.totalPoints;
  protected readonly hasGroups = this.tournament.hasGroups;
}
