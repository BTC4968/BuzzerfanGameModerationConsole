import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type VerificationKind = 'ID' | 'AGE' | 'CREATOR' | 'CLUB';
type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface Verification {
  readonly id: string;
  readonly handle: string;
  readonly kind: VerificationKind;
  readonly document: string;
  readonly submittedAt: string;
  status: VerificationStatus;
}

const KIND_LABEL: Record<VerificationKind, string> = {
  ID: 'Government ID',
  AGE: 'Age check',
  CREATOR: 'Creator',
  CLUB: 'Club / Org',
};

const MOCK: readonly Verification[] = [
  { id: 'v-501', handle: '@al_nasr_official', kind: 'CLUB', document: 'club-letterhead.pdf', submittedAt: '2026-05-17T07:15:00Z', status: 'PENDING' },
  { id: 'v-502', handle: '@maya.fc', kind: 'CREATOR', document: 'creator-form.pdf', submittedAt: '2026-05-17T05:48:00Z', status: 'PENDING' },
  { id: 'v-503', handle: '@anil_22', kind: 'ID', document: 'passport.jpg', submittedAt: '2026-05-17T03:20:00Z', status: 'PENDING' },
  { id: 'v-504', handle: '@nina.l', kind: 'AGE', document: 'dob-letter.pdf', submittedAt: '2026-05-16T21:10:00Z', status: 'APPROVED' },
  { id: 'v-505', handle: '@rashid_sport', kind: 'CREATOR', document: 'youtube-link.txt', submittedAt: '2026-05-16T16:30:00Z', status: 'REJECTED' },
  { id: 'v-506', handle: '@goalmachine', kind: 'ID', document: 'driving-licence.jpg', submittedAt: '2026-05-16T11:00:00Z', status: 'APPROVED' },
];

@Component({
  selector: 'app-verifications-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './verifications.page.html',
  styleUrls: ['../shared/admin-page.scss', './verifications.page.scss'],
})
export class VerificationsPage {
  protected readonly rows = signal<readonly Verification[]>(MOCK.map((v) => ({ ...v })));
  protected readonly query = signal('');
  protected readonly statusFilter = signal<VerificationStatus | 'ALL'>('PENDING');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.rows().filter((r) => {
      if (status !== 'ALL' && r.status !== status) return false;
      if (q.length === 0) return true;
      return (
        r.handle.toLowerCase().includes(q) ||
        r.document.toLowerCase().includes(q) ||
        KIND_LABEL[r.kind].toLowerCase().includes(q)
      );
    });
  });

  protected kindLabel(kind: VerificationKind): string {
    return KIND_LABEL[kind];
  }

  protected setStatus(value: VerificationStatus | 'ALL'): void {
    this.statusFilter.set(value);
  }

  protected approve(id: string): void {
    this.update(id, 'APPROVED');
  }

  protected reject(id: string): void {
    this.update(id, 'REJECTED');
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected trackById(_index: number, row: Verification): string {
    return row.id;
  }

  protected statusPillModifier(status: VerificationStatus): string {
    switch (status) {
      case 'PENDING':
        return 'admin-page__pill--warn';
      case 'APPROVED':
        return 'admin-page__pill--success';
      case 'REJECTED':
        return 'admin-page__pill--danger';
      default:
        return assertNever(status);
    }
  }

  private update(id: string, status: VerificationStatus): void {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, status } : r)));
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled verification status: ${value}`);
}
