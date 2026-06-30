import { ChangeDetectionStrategy, Component, Signal, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';

import { GoverningBody, Sport } from '../../models/sport.model';
import { SportsApi } from '../../services/sports-api.service';
import { SportsNavigationService } from '../../services/sports-navigation.service';
import { AddEntityDialogComponent, AddEntityPayload, EntityDialogInitial } from '../../shared/add-entity-dialog/add-entity-dialog.component';
import { BulkImportDialogComponent } from '../../shared/bulk-import-dialog/bulk-import-dialog.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog.component';
import { BreadcrumbCrumb } from '../../shared/breadcrumb-tabs/breadcrumb-tabs.component';
import { EntityHeaderComponent, EntityHeaderInput } from '../../shared/entity-header/entity-header.component';
import { KpiTileComponent } from '../../shared/kpi-tile/kpi-tile.component';
import { OnboardedBadgeComponent } from '../../shared/onboarded-badge/onboarded-badge.component';
import { SectionHeaderComponent } from '../../shared/section-header/section-header.component';
import { SportsIconComponent } from '../../shared/sports-icon/sports-icon.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-sport-detail-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    AddEntityDialogComponent,
    BulkImportDialogComponent,
    ConfirmDialogComponent,
    EntityHeaderComponent,
    KpiTileComponent,
    SectionHeaderComponent,
    OnboardedBadgeComponent,
    SportsIconComponent,
    TranslatePipe,
  ],
  templateUrl: './sport-detail.page.html',
  styleUrl: './sport-detail.page.scss',
})
export class SportDetailPage {
  private readonly api = inject(SportsApi);
  private readonly nav = inject(SportsNavigationService);
  private readonly route = inject(ActivatedRoute);

  private readonly sportId: Signal<string | null> = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('sportId'))),
    { initialValue: null },
  );

  protected readonly sport = computed<Sport | null>(() => {
    const id = this.sportId();
    if (!id) return null;
    return this.api.sports().find((s) => s.id === id) ?? null;
  });

  protected readonly dialogOpen = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly pendingDelete = signal<{ data: ConfirmDialogData; bodyId: string } | null>(null);
  protected readonly editingBodyId = signal<string | null>(null);
  protected readonly bulkOpen = signal(false);

  protected readonly editingBodyInitial = computed<EntityDialogInitial | null>(() => {
    const id = this.editingBodyId();
    if (!id) return null;
    const body = this.sport()?.governingBodies.find((b) => b.id === id);
    if (!body) return null;
    return { name: body.name, handle: body.handle, badge: body.badge };
  });

  protected readonly stats = computed(() => {
    const sport = this.sport();
    if (!sport) return { bodies: 0, orgs: 0, participants: 0 };
    return this.api.sportRowStats(sport.id);
  });

  protected readonly sportInitial = computed<EntityDialogInitial | null>(() => {
    const sport = this.sport();
    if (!sport) return null;
    return { name: sport.name, emoji: sport.emoji, color: sport.color };
  });

  protected readonly crumbs = computed<readonly BreadcrumbCrumb[]>(() => {
    const sport = this.sport();
    if (!sport) return [{ label: 'Sport', link: '/sports' }];
    return [
      { label: 'Sport', link: '/sports' },
      { label: sport.name, link: null },
    ];
  });

  constructor() {
    this.nav.clearBreadcrumbs();
    effect(() => {
      this.nav.setBreadcrumbs(this.crumbs());
    });
  }

  protected readonly header = computed<EntityHeaderInput | null>(() => {
    const sport = this.sport();
    if (!sport) return null;
    return {
      emoji: sport.emoji,
      badge: null,
      title: sport.name,
      subtitle: null,
      onboarded: sport.onboarded,
      createdAt: sport.createdAt,
      updatedAt: sport.updatedAt,
      onboardedAt: sport.onboardedAt,
      accentColor: sport.color,
    };
  });

  protected onAdd(payload: AddEntityPayload): void {
    const sport = this.sport();
    if (!sport || payload.kind !== 'body') return;
    this.api.addGoverningBody(sport.id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.dialogOpen.set(false);
  }

  protected onDelete(body: GoverningBody): void {
    this.pendingDelete.set({
      bodyId: body.id,
      data: {
        title: `Delete ${body.name}?`,
        body:
          `This also removes its ${body.organisations.length} organisation(s) ` +
          `and everything beneath them.`,
        confirmLabel: 'Delete governing body',
        danger: true,
      },
    });
  }

  protected confirmDelete(): void {
    const pending = this.pendingDelete();
    const sport = this.sport();
    if (!pending || !sport) return;
    this.api.removeGoverningBody(sport.id, pending.bodyId);
    this.pendingDelete.set(null);
  }

  protected onEditSport(payload: AddEntityPayload): void {
    const sport = this.sport();
    if (!sport || payload.kind !== 'sport') return;
    this.api.updateSport(sport.id, {
      name: payload.name,
      emoji: payload.emoji,
      color: payload.color,
    });
    this.editOpen.set(false);
  }

  protected onToggleOnboarded(): void {
    const sport = this.sport();
    if (!sport) return;
    this.api.updateSport(sport.id, { onboarded: !sport.onboarded });
  }

  protected onToggleBody(body: GoverningBody): void {
    const sport = this.sport();
    if (!sport) return;
    this.api.updateGoverningBody(sport.id, body.id, { onboarded: !body.onboarded });
  }

  protected onEditBody(body: GoverningBody): void {
    this.editingBodyId.set(body.id);
  }

  protected onBulkImport(payloads: readonly AddEntityPayload[]): void {
    const sport = this.sport();
    if (!sport) return;
    for (const p of payloads) {
      if (p.kind === 'body') {
        this.api.addGoverningBody(sport.id, {
          name: p.name,
          handle: p.handle,
          badge: p.badge,
        });
      }
    }
    this.bulkOpen.set(false);
  }

  protected onSubmitBodyEdit(payload: AddEntityPayload): void {
    const sport = this.sport();
    const id = this.editingBodyId();
    if (!sport || !id || payload.kind !== 'body') return;
    this.api.updateGoverningBody(sport.id, id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.editingBodyId.set(null);
  }
}
