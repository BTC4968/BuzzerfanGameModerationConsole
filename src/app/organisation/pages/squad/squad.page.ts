import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs/operators';

import { LoggerService } from '../../../common/services/logger.service';
import { OrganisationApi } from '../../services/organisation-api.service';
import { SquadMember, SquadSort } from '../../models/squad.model';
import { OrgUser } from '../../models/user.model';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-org-squad',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './squad.page.html',
  styleUrl: './squad.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SquadPage {
  private readonly orgApi = inject(OrganisationApi);
  private readonly router = inject(Router);
  private readonly logger = inject(LoggerService);

  protected readonly players = signal<readonly SquadMember[]>([]);
  protected readonly loading = signal<boolean>(true);
  protected readonly sortColumn = signal<'name' | 'position' | 'age' | 'agreementEnd'>('name');
  protected readonly sortDir = signal<'asc' | 'desc'>('asc');

  // Modal dialog triggers
  protected readonly modalOpen = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMsg = signal<string | null>(null);

  // Form Fields
  protected newUserId = '';
  protected newPosition = 'Midfielder';
  protected newAgreementEnd = '';

  // Selectable users for the picker. When the backend users endpoint is available
  // this populates a dropdown; otherwise the form falls back to a manual id input.
  protected readonly users = signal<readonly OrgUser[]>([]);

  protected readonly activeSort = computed<SquadSort>(() => {
    return `${this.sortColumn()}:${this.sortDir()}` as SquadSort;
  });

  protected organisationId = 'org-001';

  constructor() {
    this.loadSquad();
  }

  protected loadSquad(): void {
    this.loading.set(true);
    this.orgApi
      .getOrganisation$()
      .pipe(
        switchMap((org) => {
          this.organisationId = org.id;
          return this.orgApi.listSquad$(org.id, this.activeSort());
        }),
      )
      .subscribe({
        next: (data) => {
          this.players.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.logger.error('Failed to load squad.', err);
          this.players.set([]);
          this.loading.set(false);
        },
      });
  }

  protected toggleSort(column: 'name' | 'position' | 'age' | 'agreementEnd'): void {
    if (this.sortColumn() === column) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortColumn.set(column);
      this.sortDir.set('asc');
    }
    this.loadSquad();
  }

  protected onRowClick(member: SquadMember): void {
    void this.router.navigate(['/organisation/squad', member.userId]);
  }
  protected openAddModal(): void {
    this.newUserId = '';
    this.newPosition = 'Midfielder';
    this.newAgreementEnd = '';
    this.errorMsg.set(null);
    this.modalOpen.set(true);

    // Load the selectable users; fall back to manual id entry if unavailable.
    this.orgApi.listUsers$().subscribe({
      next: (users) => this.users.set(users),
      error: () => this.users.set([]),
    });
  }

  protected closeAddModal(): void {
    this.modalOpen.set(false);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeAddModal();
    }
  }

  protected submitAddMember(): void {
    if (!this.newUserId.trim()) {
      this.errorMsg.set('User ID is required.');
      return;
    }
    this.submitting.set(true);
    this.errorMsg.set(null);

    this.orgApi
      .addSquadMember$(this.organisationId, {
        userId: this.newUserId.trim(),
        position: this.newPosition,
        agreementEnd: this.newAgreementEnd ? this.newAgreementEnd : null,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.modalOpen.set(false);
          this.loadSquad();
        },
        error: () => {
          this.submitting.set(false);
          this.errorMsg.set('Failed to add squad member. Make sure User ID is valid.');
        },
      });
  }

  protected formatAgreementEnd(isoString: string | null): string {
    if (!isoString) return 'N/A';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    // Format: DD.MM.YYYY. (matching mockup)
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}.`;
  }
}
