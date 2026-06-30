import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { switchMap } from 'rxjs/operators';

import { LoggerService } from '../../../common/services/logger.service';
import { OrganisationApi } from '../../services/organisation-api.service';
import { Staff, StaffCategory } from '../../models/staff.model';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-org-staff',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './staff.page.html',
  styleUrl: './staff.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffPage {
  private readonly orgApi = inject(OrganisationApi);
  private readonly logger = inject(LoggerService);

  protected readonly staffList = signal<readonly Staff[]>([]);
  protected readonly loading = signal(true);

  // Dialog triggers
  protected readonly modalOpen = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMsg = signal<string | null>(null);

  // Form Fields
  protected newName = '';
  protected newRoleTitle = '';
  protected newCategory: StaffCategory = 'executive_management';
  protected newNationality = '';
  protected newPhotoUrl = '';

  protected organisationId = 'org-001';

  // Grouped computed staff lists
  protected readonly presidents = computed(() =>
    this.staffList().filter((s) => s.category === 'club_president')
  );

  protected readonly executives = computed(() =>
    this.staffList().filter((s) => s.category === 'executive_management')
  );

  protected readonly operations = computed(() =>
    this.staffList().filter((s) => s.category === 'operations_administration')
  );

  constructor() {
    this.loadStaff();
  }

  protected loadStaff(): void {
    this.loading.set(true);
    this.orgApi.getOrganisation$().pipe(
      switchMap((org) => {
        this.organisationId = org.id;
        return this.orgApi.listStaff$(org.id);
      })
    ).subscribe({
      next: (data) => {
        this.staffList.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.logger.error('Failed to load staff.', err);
        this.staffList.set([]);
        this.loading.set(false);
      },
    });
  }

  protected openAddModal(category?: StaffCategory): void {
    this.newName = '';
    this.newRoleTitle = '';
    this.newCategory = category || 'executive_management';
    this.newNationality = '';
    this.newPhotoUrl = '';
    this.errorMsg.set(null);
    this.modalOpen.set(true);
  }

  protected closeAddModal(): void {
    this.modalOpen.set(false);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeAddModal();
    }
  }

  protected submitAddStaff(): void {
    if (!this.newName.trim()) {
      this.errorMsg.set('Name is required.');
      return;
    }
    if (!this.newRoleTitle.trim()) {
      this.errorMsg.set('Role title is required.');
      return;
    }

    this.submitting.set(true);
    this.errorMsg.set(null);

    this.orgApi.addStaff$(this.organisationId, {
      name: this.newName.trim(),
      roleTitle: this.newRoleTitle.trim(),
      category: this.newCategory,
      nationality: this.newNationality.trim() || null,
      photoUrl: this.newPhotoUrl.trim() || null,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.modalOpen.set(false);
        this.loadStaff();
      },
      error: () => {
        this.submitting.set(false);
        this.errorMsg.set('Failed to add staff member.');
      },
    });
  }

  protected trackByStaffId(_index: number, person: Staff): string {
    return person.id;
  }
}
