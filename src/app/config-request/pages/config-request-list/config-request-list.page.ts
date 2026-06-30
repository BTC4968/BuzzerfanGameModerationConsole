import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../auth/auth.service';
import { ConfigurationApi } from '../../../system-config/services/configuration-api.service';
import { Configuration } from '../../../system-config/models/configuration.model';
import {
  ConfigurationRequest,
  RequestStatus,
} from '../../../system-config/models/configuration-request.model';
import { ConfigurationRequestApi } from '../../../system-config/services/configuration-request-api.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../sports/shared/confirm-dialog/confirm-dialog.component';
import { formatTimestamp } from '../../../shared/format-timestamp';
import { ToastService } from '../../../shared/toast/toast.service';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-config-request-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ConfirmDialogComponent, SkeletonComponent, TranslatePipe],
  templateUrl: './config-request-list.page.html',
  styleUrls: ['../../../admin/shared/admin-page.scss', './config-request-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigRequestListPage implements OnInit {
  private readonly configApi = inject(ConfigurationApi);
  private readonly requestApi = inject(ConfigurationRequestApi);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  protected readonly requests = signal<readonly ConfigurationRequest[]>([]);
  protected readonly configurations = signal<readonly Configuration[]>([]);
  protected readonly loading = signal(false);
  protected readonly skeletonRows = [0, 1, 2, 3];
  protected readonly query = signal('');
  protected readonly statusFilter = signal<RequestStatus | 'ALL'>('pending');

  protected readonly selectedRequest = signal<ConfigurationRequest | null>(null);
  protected readonly rejectingRequest = signal<ConfigurationRequest | null>(null);
  protected readonly rejectionReason = signal('');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly pendingApproval = signal<ConfigurationRequest | null>(null);
  protected readonly pendingRejection = signal<{ request: ConfigurationRequest; reason: string } | null>(null);

  protected readonly approveConfirmData = computed<ConfirmDialogData | null>(() => {
    const req = this.pendingApproval();
    if (!req) return null;
    return {
      title: this.i18n.translate('configReq.approveTitle'),
      body: `${this.i18n.translate('configReq.approveBodyPre')} "${this.getConfigKey(req.configurationId)}"${this.i18n.translate('configReq.approveBodyPost')}`,
      confirmLabel: this.i18n.translate('configReq.approve'),
      cancelLabel: this.i18n.translate('common.cancel'),
      danger: false,
    };
  });

  protected readonly rejectConfirmData = computed<ConfirmDialogData | null>(() => {
    const data = this.pendingRejection();
    if (!data) return null;
    return {
      title: this.i18n.translate('configReq.rejectTitle'),
      body: `${this.i18n.translate('configReq.rejectBodyPre')} "${this.getConfigKey(data.request.configurationId)}"${this.i18n.translate('configReq.rejectBodyPost')}`,
      confirmLabel: this.i18n.translate('configReq.reject'),
      cancelLabel: this.i18n.translate('common.cancel'),
      danger: true,
    };
  });

  protected readonly isAdmin = this.auth.isAdmin;

  protected readonly filteredRequests = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const configs = this.configurations();

    return this.requests().filter((r) => {
      // 1. Status Filter
      if (status !== 'ALL' && r.status !== status) {
        return false;
      }
      // 2. Query Search
      if (q.length === 0) {
        return true;
      }

      const configKey = configs.find((c) => c.id === r.configurationId)?.key?.toLowerCase() ?? '';
      const requester = r.requestedBy.toLowerCase();
      const note = r.newNote.toLowerCase();

      return configKey.includes(q) || requester.includes(q) || note.includes(q);
    });
  });

  protected readonly counts = computed(() => {
    const all = this.requests();
    return {
      pending: all.filter((r) => r.status === 'pending').length,
      approved: all.filter((r) => r.status === 'approved').length,
      rejected: all.filter((r) => r.status === 'rejected').length,
    };
  });

  ngOnInit(): void {
    this.loadData();
  }

  protected loadData(): void {
    this.loading.set(true);
    this.configApi.list$().subscribe({
      next: (configs) => {
        this.configurations.set(configs);
        this.loadRequests();
      },
      error: (error) => {
        this.handleError(error);
        this.loadRequests();
      },
    });
  }

  private loadRequests(): void {
    this.requestApi.list$().subscribe({
      next: (reqs) => {
        this.requests.set(reqs);
        this.loading.set(false);
      },
      error: (error) => {
        this.handleError(error);
        this.loading.set(false);
      },
    });
  }

  protected setFilter(status: RequestStatus | 'ALL'): void {
    this.statusFilter.set(status);
  }

  protected viewDetails(request: ConfigurationRequest): void {
    this.selectedRequest.set(request);
    this.errorMessage.set(null);
  }

  protected closeModal(): void {
    this.selectedRequest.set(null);
    this.rejectingRequest.set(null);
    this.pendingApproval.set(null);
    this.pendingRejection.set(null);
  }

  protected onBackdropClick(event: MouseEvent, modalType: 'details' | 'reject'): void {
    if (event.target === event.currentTarget) {
      if (modalType === 'details') {
        this.closeModal();
      } else {
        this.cancelReject();
      }
    }
  }

  protected approve(request: ConfigurationRequest): void {
    if (this.submitting() || !this.isAdmin()) {
      return;
    }
    this.pendingApproval.set(request);
  }

  protected confirmApprove(): void {
    const request = this.pendingApproval();
    if (!request || this.submitting() || !this.isAdmin()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.pendingApproval.set(null);

    this.requestApi.approve$(request.id).subscribe({
      next: (updatedRequest) => {
        this.requests.update((list) =>
          list.map((r) => (r.id === updatedRequest.id ? updatedRequest : r)),
        );
        this.selectedRequest.set(null);
        this.submitting.set(false);
        this.toast.success('Request approved');
        this.loadData();
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected startReject(request: ConfigurationRequest): void {
    this.rejectingRequest.set(request);
    this.rejectionReason.set('');
    this.errorMessage.set(null);
  }

  protected cancelReject(): void {
    this.rejectingRequest.set(null);
    this.rejectionReason.set('');
    this.pendingRejection.set(null);
  }

  protected submitRejection(): void {
    const request = this.rejectingRequest();
    const reason = this.rejectionReason().trim();

    if (!request || this.submitting() || !this.isAdmin()) {
      return;
    }

    if (reason.length === 0) {
      this.errorMessage.set('Rejection reason is required.');
      return;
    }

    this.pendingRejection.set({ request, reason });
  }

  protected confirmReject(): void {
    const data = this.pendingRejection();
    if (!data || this.submitting() || !this.isAdmin()) {
      return;
    }

    const { request, reason } = data;
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.pendingRejection.set(null);

    this.requestApi.reject$(request.id, reason).subscribe({
      next: (updatedRequest) => {
        this.requests.update((list) =>
          list.map((r) => (r.id === updatedRequest.id ? updatedRequest : r)),
        );
        this.selectedRequest.set(null);
        this.rejectingRequest.set(null);
        this.submitting.set(false);
        this.toast.success('Request rejected');
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected getConfigKey(configId: string): string {
    return this.configurations().find((c) => c.id === configId)?.key ?? 'Unknown Config';
  }

  protected getRequestType(request: ConfigurationRequest): string {
    return request.previousValue !== null
      ? this.i18n.translate('configReq.typeEdit')
      : this.i18n.translate('configReq.typeCreate');
  }

  protected statusLabel(status: RequestStatus): string {
    return this.i18n.translate(`configReq.${status}`);
  }

  protected prettifyJson(jsonStr: string | null): string {
    if (!jsonStr) {
      return 'None';
    }
    try {
      return JSON.stringify(JSON.parse(jsonStr), null, 2);
    } catch {
      return jsonStr;
    }
  }

  protected formatDate(iso: string): string {
    return formatTimestamp(iso);
  }

  protected statusPillModifier(status: RequestStatus): string {
    switch (status) {
      case 'pending':
        return 'admin-page__pill--warn';
      case 'approved':
        return 'admin-page__pill--success';
      case 'rejected':
        return 'admin-page__pill--danger';
    }
  }

  protected trackById(_index: number, row: ConfigurationRequest): string {
    return row.id;
  }

  private handleError(error: unknown): void {
    let message = 'Request failed.';
    if (error instanceof Error) {
      message = error.message;
    } else if (typeof error === 'object' && error !== null && 'error' in error) {
      const serverErr = (error as { error: { error?: string; message?: string } }).error;
      message = serverErr.message || serverErr.error || 'Server error occurred.';
    }
    this.errorMessage.set(message);
    this.toast.error(message);
  }
}
