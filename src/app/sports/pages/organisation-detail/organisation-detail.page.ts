import { ChangeDetectionStrategy, Component, Signal, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';

import { GoverningBody, Organisation, Participant, Sport } from '../../models/sport.model';
import { SportsApi } from '../../services/sports-api.service';
import { SportsNavigationService } from '../../services/sports-navigation.service';
import { AddEntityDialogComponent, AddEntityPayload, EntityDialogInitial } from '../../shared/add-entity-dialog/add-entity-dialog.component';
import { BulkImportDialogComponent } from '../../shared/bulk-import-dialog/bulk-import-dialog.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog.component';
import { BreadcrumbCrumb } from '../../shared/breadcrumb-tabs/breadcrumb-tabs.component';
import { EntityHeaderComponent, EntityHeaderInput } from '../../shared/entity-header/entity-header.component';
import { OnboardedBadgeComponent } from '../../shared/onboarded-badge/onboarded-badge.component';
import { SectionHeaderComponent } from '../../shared/section-header/section-header.component';
import { SportsIconComponent } from '../../shared/sports-icon/sports-icon.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface RouteIds {
  readonly sportId: string | null;
  readonly bodyId: string | null;
  readonly orgId: string | null;
}

@Component({
  selector: 'app-organisation-detail-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    AddEntityDialogComponent,
    BulkImportDialogComponent,
    ConfirmDialogComponent,
    EntityHeaderComponent,
    SectionHeaderComponent,
    OnboardedBadgeComponent,
    SportsIconComponent,
    TranslatePipe,
  ],
  templateUrl: './organisation-detail.page.html',
  styleUrl: './organisation-detail.page.scss',
})
export class OrganisationDetailPage {
  private readonly api = inject(SportsApi);
  private readonly nav = inject(SportsNavigationService);
  private readonly route = inject(ActivatedRoute);

  private readonly ids: Signal<RouteIds> = toSignal(
    this.route.paramMap.pipe(
      map((p) => ({
        sportId: p.get('sportId'),
        bodyId: p.get('bodyId'),
        orgId: p.get('orgId'),
      })),
    ),
    { initialValue: { sportId: null, bodyId: null, orgId: null } },
  );

  protected readonly sport = computed<Sport | null>(() => {
    const id = this.ids().sportId;
    return id ? this.api.sports().find((s) => s.id === id) ?? null : null;
  });

  protected readonly body = computed<GoverningBody | null>(() => {
    const { bodyId } = this.ids();
    return bodyId ? this.sport()?.governingBodies.find((b) => b.id === bodyId) ?? null : null;
  });

  protected readonly organisation = computed<Organisation | null>(() => {
    const { orgId } = this.ids();
    return orgId ? this.body()?.organisations.find((o) => o.id === orgId) ?? null : null;
  });

  protected readonly dialogOpen = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly pendingDelete = signal<{ data: ConfirmDialogData; participantId: string } | null>(null);
  protected readonly editingParticipantId = signal<string | null>(null);
  protected readonly bulkOpen = signal(false);
  protected readonly query = signal('');

  protected readonly filteredParticipants = computed<readonly Participant[]>(() => {
    const list = this.organisation()?.participants ?? [];
    const q = this.query().trim().toLowerCase();
    if (q.length === 0) return list;
    return list.filter((p) => p.name.toLowerCase().includes(q));
  });

  protected readonly editingParticipantInitial = computed<EntityDialogInitial | null>(() => {
    const id = this.editingParticipantId();
    if (!id) return null;
    const p = this.organisation()?.participants.find((x) => x.id === id);
    if (!p) return null;
    return { name: p.name, handle: p.handle, badge: p.badge };
  });

  protected readonly orgInitial = computed<EntityDialogInitial | null>(() => {
    const org = this.organisation();
    if (!org) return null;
    return { name: org.name, handle: org.handle, badge: org.badge };
  });

  protected readonly crumbs = computed<readonly BreadcrumbCrumb[]>(() => {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const out: BreadcrumbCrumb[] = [{ label: 'Sport', link: '/sports' }];
    if (sport) out.push({ label: sport.name, link: `/sports/${sport.id}` });
    if (sport && body) out.push({ label: body.name, link: `/sports/${sport.id}/${body.id}` });
    if (org) out.push({ label: org.name, link: null });
    return out;
  });

  constructor() {
    this.nav.clearBreadcrumbs();
    effect(() => {
      this.nav.setBreadcrumbs(this.crumbs());
    });
  }

  protected readonly header = computed<EntityHeaderInput | null>(() => {
    const org = this.organisation();
    if (!org) return null;
    return {
      emoji: '🏆',
      badge: org.badge,
      title: org.name,
      onboarded: org.onboarded,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
      onboardedAt: org.onboardedAt,
      accentColor: null,
    };
  });

  protected readonly onboardedParticipantCount = computed(() => {
    return this.organisation()?.participants.filter((p) => p.onboarded).length ?? 0;
  });

  protected onAdd(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    if (!sport || !body || !org || payload.kind !== 'participant') return;
    this.api.addParticipant(sport.id, body.id, org.id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.dialogOpen.set(false);
  }

  protected onDelete(participant: Participant): void {
    this.pendingDelete.set({
      participantId: participant.id,
      data: {
        title: `Delete ${participant.name}?`,
        body: `This also removes its ${participant.members.length} squad member(s).`,
        confirmLabel: 'Delete participant',
        danger: true,
      },
    });
  }

  protected confirmDelete(): void {
    const pending = this.pendingDelete();
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    if (!pending || !sport || !body || !org) return;
    this.api.removeParticipant(sport.id, body.id, org.id, pending.participantId);
    this.pendingDelete.set(null);
  }

  protected onBulkImport(payloads: readonly AddEntityPayload[]): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    if (!sport || !body || !org) return;
    for (const p of payloads) {
      if (p.kind === 'participant') {
        this.api.addParticipant(sport.id, body.id, org.id, {
          name: p.name,
          handle: p.handle,
          badge: p.badge,
        });
      }
    }
    this.bulkOpen.set(false);
  }

  protected onEditOrg(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    if (!sport || !body || !org || payload.kind !== 'organisation') return;
    this.api.updateOrganisation(sport.id, body.id, org.id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.editOpen.set(false);
  }

  protected onToggleOnboarded(): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    if (!sport || !body || !org) return;
    this.api.updateOrganisation(sport.id, body.id, org.id, { onboarded: !org.onboarded });
  }

  protected onToggleParticipant(p: Participant): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    if (!sport || !body || !org) return;
    this.api.updateParticipant(sport.id, body.id, org.id, p.id, { onboarded: !p.onboarded });
  }

  protected onEditParticipantRow(p: Participant): void {
    this.editingParticipantId.set(p.id);
  }

  protected onSubmitParticipantEdit(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const id = this.editingParticipantId();
    if (!sport || !body || !org || !id || payload.kind !== 'participant') return;
    this.api.updateParticipant(sport.id, body.id, org.id, id, {
      name: payload.name,
      handle: payload.handle,
      badge: payload.badge,
    });
    this.editingParticipantId.set(null);
  }
}
