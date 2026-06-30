import { ChangeDetectionStrategy, Component, Signal, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';

import { GoverningBody, Organisation, Sport } from '../../models/sport.model';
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

interface RouteIds {
  readonly sportId: string | null;
  readonly bodyId: string | null;
}

@Component({
  selector: 'app-body-detail-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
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
  templateUrl: './body-detail.page.html',
  styleUrl: './body-detail.page.scss',
})
export class BodyDetailPage {
  private readonly api = inject(SportsApi);
  private readonly nav = inject(SportsNavigationService);
  private readonly route = inject(ActivatedRoute);

  private readonly ids: Signal<RouteIds> = toSignal(
    this.route.paramMap.pipe(
      map((p) => ({ sportId: p.get('sportId'), bodyId: p.get('bodyId') })),
    ),
    { initialValue: { sportId: null, bodyId: null } },
  );

  protected readonly sport = computed<Sport | null>(() => {
    const id = this.ids().sportId;
    return id ? this.api.sports().find((s) => s.id === id) ?? null : null;
  });

  protected readonly body = computed<GoverningBody | null>(() => {
    const { bodyId } = this.ids();
    return bodyId ? this.sport()?.governingBodies.find((b) => b.id === bodyId) ?? null : null;
  });

  protected readonly dialogOpen = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly pendingDelete = signal<{ data: ConfirmDialogData; orgId: string } | null>(null);
  protected readonly editingOrgId = signal<string | null>(null);
  protected readonly bulkOpen = signal(false);
  protected readonly query = signal('');

  protected readonly filteredOrgs = computed<readonly Organisation[]>(() => {
    const orgs = this.body()?.organisations ?? [];
    const q = this.query().trim().toLowerCase();
    if (q.length === 0) return orgs;
    return orgs.filter((o) => o.name.toLowerCase().includes(q));
  });

  protected readonly editingOrgInitial = computed<EntityDialogInitial | null>(() => {
    const id = this.editingOrgId();
    if (!id) return null;
    const org = this.body()?.organisations.find((o) => o.id === id);
    if (!org) return null;
    return { name: org.name, handle: org.handle, badge: org.badge };
  });

  protected readonly bodyInitial = computed<EntityDialogInitial | null>(() => {
    const body = this.body();
    if (!body) return null;
    return { name: body.name, handle: body.handle, badge: body.badge };
  });

  protected readonly crumbs = computed<readonly BreadcrumbCrumb[]>(() => {
    const sport = this.sport();
    const body = this.body();
    const out: BreadcrumbCrumb[] = [{ label: 'Sport', link: '/sports' }];
    if (sport) out.push({ label: sport.name, link: `/sports/${sport.id}` });
    if (body) out.push({ label: body.name, link: null });
    return out;
  });

  constructor() {
    this.nav.clearBreadcrumbs();
    effect(() => {
      this.nav.setBreadcrumbs(this.crumbs());
    });
  }

  protected readonly header = computed<EntityHeaderInput | null>(() => {
    const body = this.body();
    if (!body) return null;
    return {
      emoji: '⚽',
      badge: body.badge,
      title: body.name,
      onboarded: body.onboarded,
      createdAt: body.createdAt,
      updatedAt: body.updatedAt,
      onboardedAt: body.onboardedAt,
      accentColor: null,
    };
  });

  protected readonly onboardedOrgCount = computed(() => {
    return this.body()?.organisations.filter((o) => o.onboarded).length ?? 0;
  });

  protected readonly totalParticipants = computed(() => {
    return this.body()?.organisations.reduce((acc, o) => acc + o.participants.length, 0) ?? 0;
  });

  protected onAdd(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    if (!sport || !body || payload.kind !== 'organisation') return;
    this.api.addOrganisation(sport.id, body.id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.dialogOpen.set(false);
  }

  protected onDelete(org: Organisation): void {
    this.pendingDelete.set({
      orgId: org.id,
      data: {
        title: `Delete ${org.name}?`,
        body:
          `This also removes its ${org.participants.length} participant(s) ` +
          `and everything beneath them.`,
        confirmLabel: 'Delete organisation',
        danger: true,
      },
    });
  }

  protected confirmDelete(): void {
    const pending = this.pendingDelete();
    const sport = this.sport();
    const body = this.body();
    if (!pending || !sport || !body) return;
    this.api.removeOrganisation(sport.id, body.id, pending.orgId);
    this.pendingDelete.set(null);
  }

  protected onBulkImport(payloads: readonly AddEntityPayload[]): void {
    const sport = this.sport();
    const body = this.body();
    if (!sport || !body) return;
    for (const p of payloads) {
      if (p.kind === 'organisation') {
        this.api.addOrganisation(sport.id, body.id, {
          name: p.name,
          handle: p.handle,
          badge: p.badge,
        });
      }
    }
    this.bulkOpen.set(false);
  }

  protected onEditBody(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    if (!sport || !body || payload.kind !== 'body') return;
    this.api.updateGoverningBody(sport.id, body.id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.editOpen.set(false);
  }

  protected onToggleOnboarded(): void {
    const sport = this.sport();
    const body = this.body();
    if (!sport || !body) return;
    this.api.updateGoverningBody(sport.id, body.id, { onboarded: !body.onboarded });
  }

  protected onToggleOrg(org: Organisation): void {
    const sport = this.sport();
    const body = this.body();
    if (!sport || !body) return;
    this.api.updateOrganisation(sport.id, body.id, org.id, { onboarded: !org.onboarded });
  }

  protected onEditOrgRow(org: Organisation): void {
    this.editingOrgId.set(org.id);
  }

  protected onSubmitOrgEdit(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const id = this.editingOrgId();
    if (!sport || !body || !id || payload.kind !== 'organisation') return;
    this.api.updateOrganisation(sport.id, body.id, id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.editingOrgId.set(null);
  }
}
