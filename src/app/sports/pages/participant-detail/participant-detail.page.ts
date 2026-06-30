import { ChangeDetectionStrategy, Component, Signal, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs/operators';

import { GoverningBody, Member, Organisation, Participant, Sport } from '../../models/sport.model';
import { SportsApi } from '../../services/sports-api.service';
import { SportsNavigationService } from '../../services/sports-navigation.service';
import { AddEntityDialogComponent, AddEntityPayload, EntityDialogInitial } from '../../shared/add-entity-dialog/add-entity-dialog.component';
import { BulkImportDialogComponent } from '../../shared/bulk-import-dialog/bulk-import-dialog.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog.component';
import { BreadcrumbCrumb } from '../../shared/breadcrumb-tabs/breadcrumb-tabs.component';
import { EntityHeaderComponent, EntityHeaderInput } from '../../shared/entity-header/entity-header.component';
import { SectionHeaderComponent } from '../../shared/section-header/section-header.component';
import { SportsIconComponent } from '../../shared/sports-icon/sports-icon.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface RouteIds {
  readonly sportId: string | null;
  readonly bodyId: string | null;
  readonly orgId: string | null;
  readonly participantId: string | null;
}

@Component({
  selector: 'app-participant-detail-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    AddEntityDialogComponent,
    BulkImportDialogComponent,
    ConfirmDialogComponent,
    EntityHeaderComponent,
    SectionHeaderComponent,
    SportsIconComponent,
    TranslatePipe,
  ],
  templateUrl: './participant-detail.page.html',
  styleUrl: './participant-detail.page.scss',
})
export class ParticipantDetailPage {
  private readonly api = inject(SportsApi);
  private readonly nav = inject(SportsNavigationService);
  private readonly route = inject(ActivatedRoute);

  private readonly ids: Signal<RouteIds> = toSignal(
    this.route.paramMap.pipe(
      map((p) => ({
        sportId: p.get('sportId'),
        bodyId: p.get('bodyId'),
        orgId: p.get('orgId'),
        participantId: p.get('participantId'),
      })),
    ),
    { initialValue: { sportId: null, bodyId: null, orgId: null, participantId: null } },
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

  protected readonly participant = computed<Participant | null>(() => {
    const { participantId } = this.ids();
    return participantId
      ? this.organisation()?.participants.find((p) => p.id === participantId) ?? null
      : null;
  });

  protected readonly dialogOpen = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly pendingDelete = signal<{ data: ConfirmDialogData; memberId: string } | null>(null);
  protected readonly editingMemberId = signal<string | null>(null);
  protected readonly bulkOpen = signal(false);
  protected readonly query = signal('');
  protected readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');

  protected readonly activeMemberCount = computed(() =>
    (this.participant()?.members ?? []).filter((m) => m.isActive).length,
  );

  protected readonly inactiveMemberCount = computed(() =>
    (this.participant()?.members ?? []).filter((m) => !m.isActive).length,
  );


  protected readonly filteredMembers = computed<readonly Member[]>(() => {
    const list = this.participant()?.members ?? [];
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return list.filter((m) => {
      if (status === 'active' && !m.isActive) return false;
      if (status === 'inactive' && m.isActive) return false;
      if (q.length === 0) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        String(m.number).includes(q)
      );
    });
  });


  protected readonly editingMemberInitial = computed<EntityDialogInitial | null>(() => {
    const id = this.editingMemberId();
    if (!id) return null;
    const m = this.participant()?.members.find((x) => x.id === id);
    if (!m) return null;
    return { name: m.name, number: m.number, role: m.role, photo: m.photo, isActive: m.isActive };
  });


  protected readonly participantInitial = computed<EntityDialogInitial | null>(() => {
    const p = this.participant();
    if (!p) return null;
    return { name: p.name, handle: p.handle, badge: p.badge };
  });

  protected readonly crumbs = computed<readonly BreadcrumbCrumb[]>(() => {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    const out: BreadcrumbCrumb[] = [{ label: 'Sport', link: '/sports' }];
    if (sport) out.push({ label: sport.name, link: `/sports/${sport.id}` });
    if (sport && body) out.push({ label: body.name, link: `/sports/${sport.id}/${body.id}` });
    if (sport && body && org) {
      out.push({ label: org.name, link: `/sports/${sport.id}/${body.id}/${org.id}` });
    }
    if (p) out.push({ label: p.name, link: null });
    return out;
  });

  constructor() {
    this.nav.clearBreadcrumbs();
    effect(() => {
      this.nav.setBreadcrumbs(this.crumbs());
    });
  }

  protected readonly header = computed<EntityHeaderInput | null>(() => {
    const p = this.participant();
    if (!p) return null;
    return {
      emoji: '🏟️',
      badge: p.badge,
      title: p.name,
      onboarded: p.onboarded,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      onboardedAt: p.onboardedAt,
      accentColor: null,
    };
  });

  protected onAdd(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    if (!sport || !body || !org || !p || payload.kind !== 'member') return;
    this.api.addMember(sport.id, body.id, org.id, p.id, {
      name: payload.name,
      number: payload.number,
      role: payload.role,
      photo: payload.photo,
      isActive: payload.isActive,
    });

    this.dialogOpen.set(false);
  }

  protected onDeleteMember(member: Member): void {
    this.pendingDelete.set({
      memberId: member.id,
      data: {
        title: `Delete ${member.name}?`,
        body: `Removes #${member.number} (${member.role}) from the squad.`,
        confirmLabel: 'Delete member',
        danger: true,
      },
    });
  }

  protected confirmDelete(): void {
    const pending = this.pendingDelete();
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    if (!pending || !sport || !body || !org || !p) return;
    this.api.removeMember(sport.id, body.id, org.id, p.id, pending.memberId);
    this.pendingDelete.set(null);
  }

  protected onEditParticipant(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    if (!sport || !body || !org || !p || payload.kind !== 'participant') return;
    this.api.updateParticipant(sport.id, body.id, org.id, p.id, {
      name: payload.name,
      handle: payload.handle,
    });
    this.editOpen.set(false);
  }

  protected onToggleOnboarded(): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    if (!sport || !body || !org || !p) return;
    this.api.updateParticipant(sport.id, body.id, org.id, p.id, { onboarded: !p.onboarded });
  }

  protected onBulkImport(payloads: readonly AddEntityPayload[]): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    if (!sport || !body || !org || !p) return;
    for (const item of payloads) {
      if (item.kind === 'member') {
        this.api.addMember(sport.id, body.id, org.id, p.id, {
          name: item.name,
          number: item.number,
          role: item.role,
          photo: item.photo,
        });
      }
    }
    this.bulkOpen.set(false);
  }

  protected onEditMember(m: Member): void {
    this.editingMemberId.set(m.id);
  }

  protected onSubmitMemberEdit(payload: AddEntityPayload): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    const id = this.editingMemberId();
    if (!sport || !body || !org || !p || !id || payload.kind !== 'member') return;
    this.api.updateMember(sport.id, body.id, org.id, p.id, id, {
      name: payload.name,
      number: payload.number,
      role: payload.role,
      photo: payload.photo,
      isActive: payload.isActive,
    });
    this.editingMemberId.set(null);
  }

  protected onToggleMemberActive(m: Member): void {
    const sport = this.sport();
    const body = this.body();
    const org = this.organisation();
    const p = this.participant();
    if (!sport || !body || !org || !p) return;
    this.api.updateMember(sport.id, body.id, org.id, p.id, m.id, { isActive: !m.isActive });
  }
}
