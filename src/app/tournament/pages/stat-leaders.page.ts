import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { KpiTileComponent } from '../../sports/shared/kpi-tile/kpi-tile.component';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { TournamentService } from '../services/tournament.service';

@Component({
  selector: 'app-stat-leaders-page',
  standalone: true,
  imports: [KpiTileComponent, TranslatePipe],
  templateUrl: './stat-leaders.page.html',
  styleUrls: ['../tournament-page.scss', './stat-leaders.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatLeadersPage {
  protected readonly tournament = inject(TournamentService);
  protected readonly isLoading = this.tournament.isLoadingLeaders;
  protected readonly isEmpty = this.tournament.isLeadersEmpty;
  protected readonly leaders = this.tournament.leaders;
  protected readonly hasLeaders = this.tournament.hasLeaders;
  protected readonly topLeaders = this.tournament.topLeaders;
  protected readonly topPlayer = this.tournament.topPlayer;
  protected readonly bestGoalkeeper = computed(() => this.leaders()[1]?.player ?? 'TBD');
  protected readonly bestAssists = computed(() => this.leaders()[2]?.player ?? 'TBD');

  protected trackByCategory(_index: number, leader: { readonly category: string }): string {
    return leader.category;
  }
}
