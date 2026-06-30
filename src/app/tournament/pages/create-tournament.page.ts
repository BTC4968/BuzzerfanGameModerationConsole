import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../auth/auth.service';
import { KpiTileComponent } from '../../sports/shared/kpi-tile/kpi-tile.component';
import { DropdownComponent, DropdownOption } from '../../shared/components/dropdown/dropdown.component';
import { I18nService } from '../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { TournamentFormat, TournamentService } from '../services/tournament.service';

@Component({
  selector: 'app-create-tournament-page',
  standalone: true,
  imports: [KpiTileComponent, TranslatePipe, DropdownComponent],
  templateUrl: './create-tournament.page.html',
  styleUrls: ['../tournament-page.scss', './create-tournament.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTournamentPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  protected readonly tournament = inject(TournamentService);

  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly formatOptions = computed<DropdownOption[]>(() => {
    this.i18n.currentLang();
    return [
      { value: 'group_knockout', label: this.i18n.translate('tournament.create.formatGroups') },
      { value: 'knockout', label: this.i18n.translate('tournament.create.formatKnockout') },
    ];
  });
  protected readonly tournamentName = this.tournament.tournamentName;
  protected readonly format = this.tournament.format;
  protected readonly clubs = this.tournament.clubs;
  protected readonly nameTouched = this.tournament.nameTouched;
  protected readonly attemptedSubmit = this.tournament.attemptedSubmit;
  protected readonly isSubmitting = this.tournament.isCreating;
  protected readonly selectedClubs = this.tournament.selectedClubs;
  protected readonly selectedLeagues = this.tournament.selectedLeagues;
  protected readonly totalClubs = this.tournament.totalClubs;
  protected readonly formatLabel = this.tournament.formatLabel;
  protected readonly nameError = this.tournament.nameError;
  protected readonly clubError = this.tournament.clubError;
  protected readonly selectionSummary = this.tournament.selectionSummary;
  protected readonly submitLabel = this.tournament.submitLabel;
  protected readonly canSubmit = this.tournament.canSubmit;
  protected readonly formatError = this.tournament.formatError;

  protected onNameInput(event: Event): void {
    if (!this.isAdmin()) {
      return;
    }
    this.tournament.setTournamentName((event.target as HTMLInputElement).value);
  }

  protected onNameBlur(): void {
    if (!this.isAdmin()) {
      return;
    }
    this.tournament.markNameTouched();
  }

  protected onFormatChange(value: string): void {
    if (!this.isAdmin()) {
      return;
    }
    this.tournament.selectFormat(value as TournamentFormat);
  }

  protected toggleClub(id: string): void {
    if (!this.isAdmin()) {
      return;
    }
    this.tournament.toggleClub(id);
  }

  protected onNumGroupsInput(event: Event): void {
    if (!this.isAdmin()) {
      return;
    }
    this.tournament.setNumGroups(Number((event.target as HTMLInputElement).value));
  }

  protected onAdvancePerGroupInput(event: Event): void {
    if (!this.isAdmin()) {
      return;
    }
    this.tournament.setAdvancePerGroup(Number((event.target as HTMLInputElement).value));
  }

  protected createTournament(): void {
    if (!this.isAdmin()) {
      return;
    }

    this.tournament.createTournament().subscribe({
      next: (detail) => {
        void this.router.navigate([
          '/tournaments',
          detail.format === 'knockout' ? 'knockout' : 'groups',
        ]);
      },
    });
  }

  protected nameDescribedBy(): string {
    return this.nameError() ? 'tournament-name-hint tournament-name-error' : 'tournament-name-hint';
  }
}
