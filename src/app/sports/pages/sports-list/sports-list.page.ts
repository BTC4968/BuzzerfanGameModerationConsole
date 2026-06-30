import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Sport } from '../../models/sport.model';
import { SportsApi } from '../../services/sports-api.service';
import { SportsNavigationService } from '../../services/sports-navigation.service';
import {
  AddEntityDialogComponent,
  AddEntityPayload,
  EntityDialogInitial,
} from '../../shared/add-entity-dialog/add-entity-dialog.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/confirm-dialog/confirm-dialog.component';
import { BreadcrumbCrumb } from '../../shared/breadcrumb-tabs/breadcrumb-tabs.component';
import { KpiTileComponent } from '../../shared/kpi-tile/kpi-tile.component';
import { SportsIconComponent } from '../../shared/sports-icon/sports-icon.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface SportRowView {
  readonly sport: Sport;
  readonly bodies: number;
  readonly orgs: number;
  readonly participants: number;
}

@Component({
  selector: 'app-sports-list-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    KpiTileComponent,
    AddEntityDialogComponent,
    ConfirmDialogComponent,
    SportsIconComponent,
    TranslatePipe,
  ],
  templateUrl: './sports-list.page.html',
  styleUrl: './sports-list.page.scss',
})
export class SportsListPage {
  private readonly api = inject(SportsApi);
  private readonly nav = inject(SportsNavigationService);

  protected readonly sports = this.api.sports;
  protected readonly totals = this.api.totals;
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<boolean>(false);
  protected readonly pendingDelete = signal<{ data: ConfirmDialogData; sportId: string } | null>(
    null,
  );
  protected readonly editingSportId = signal<string | null>(null);

  constructor() {
    this.nav.setBreadcrumbs([{ label: 'Sport', link: null } satisfies BreadcrumbCrumb]);
    this.loadSports();
  }
    /*
      NOTE: SportsApi loads data synchronously from localStorage — there is
      no async operation, so loading is already complete by the time this
      component is constructed. We use a setTimeout(600) here purely to allow
      the browser to paint the loading skeleton for one frame, making the
      loading state visible and testable. When this service is replaced with
      a real HTTP call, remove the setTimeout and set loading=false
      inside the subscription/callback instead.
    */
  private loadSports(): void {
    this.loading.set(true);
    this.error.set(false);

    try {
      this.api.sports();
      this.loading.set(false);
    } catch {
      this.error.set(true);
      this.loading.set(false);
    }
  }

  protected retry(): void {
    this.loadSports();
  }
  protected readonly editingSportInitial = computed<EntityDialogInitial | null>(() => {
    const id = this.editingSportId();
    if (!id) return null;
    const sport = this.api.sports().find((s) => s.id === id);
    if (!sport) return null;
    return { name: sport.name, emoji: sport.emoji, color: sport.color };
  });

  protected readonly rows = computed<readonly SportRowView[]>(() => {
    const q = this.api.query().trim().toLowerCase();
    return this.sports()
      .filter((sport) => (q.length === 0 ? true : sport.name.toLowerCase().includes(q)))
      .map((sport) => ({ sport, ...this.api.sportRowStats(sport.id) }));
  });

  protected formatTotal(value: number): string {
    return value.toLocaleString();
  }

  protected trackBySport(_index: number, row: SportRowView): string {
    return row.sport.id;
  }

  protected onDelete(sport: Sport): void {
    const stats = this.api.sportRowStats(sport.id);
    this.pendingDelete.set({
      sportId: sport.id,
      data: {
        title: `Delete ${sport.name}?`,
        body:
          `This also removes its ${stats.bodies} governing body / bodies, ` +
          `${stats.orgs} organisation(s), and ${stats.participants} participant(s).`,
        confirmLabel: 'Delete sport',
        danger: true,
      },
    });
  }

  protected confirmDelete(): void {
    const pending = this.pendingDelete();
    if (!pending) return;
    this.api.removeSport(pending.sportId);
    this.pendingDelete.set(null);
  }

  protected onEditSport(sport: Sport): void {
    this.editingSportId.set(sport.id);
  }

  protected onSubmitSportEdit(payload: AddEntityPayload): void {
    const id = this.editingSportId();
    if (!id || payload.kind !== 'sport') return;
    this.api.updateSport(id, {
      name: payload.name,
      emoji: payload.emoji,
      color: payload.color,
    });
    this.editingSportId.set(null);
  }
}
