import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface Registration {
  readonly id: string;
  readonly handle: string;
  readonly email: string;
  readonly country: string;
  readonly submittedAt: string;
  status: RegistrationStatus;
}

const MOCK: readonly Registration[] = [
  { id: 'r-1042', handle: '@anil_22', email: 'anil.k@buzzer.fan', country: 'IN', submittedAt: '2026-05-17T08:14:00Z', status: 'PENDING' },
  { id: 'r-1041', handle: '@nina.l', email: 'nina.l@gmail.com', country: 'BA', submittedAt: '2026-05-17T07:42:00Z', status: 'PENDING' },
  { id: 'r-1040', handle: '@rashid_sport', email: 'rashid@me.com', country: 'AE', submittedAt: '2026-05-17T06:11:00Z', status: 'PENDING' },
  { id: 'r-1039', handle: '@maya.fc', email: 'maya.fc@outlook.com', country: 'GB', submittedAt: '2026-05-16T22:30:00Z', status: 'APPROVED' },
  { id: 'r-1038', handle: '@goalmachine', email: 'gm@goal.io', country: 'DE', submittedAt: '2026-05-16T19:02:00Z', status: 'APPROVED' },
  { id: 'r-1037', handle: '@sam_99', email: 'sam99@yahoo.com', country: 'US', submittedAt: '2026-05-16T15:45:00Z', status: 'REJECTED' },
  { id: 'r-1036', handle: '@lara.t', email: 'lara.t@protonmail.com', country: 'FR', submittedAt: '2026-05-16T12:18:00Z', status: 'APPROVED' },
  { id: 'r-1035', handle: '@arena_pro', email: 'arena.pro@buzzer.fan', country: 'IN', submittedAt: '2026-05-16T09:50:00Z', status: 'PENDING' },
];

@Component({
  selector: 'app-registrations-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './registrations.page.html',
  styleUrls: ['../shared/admin-page.scss', './registrations.page.scss'],
})
export class RegistrationsPage {
  protected readonly rows = signal<readonly Registration[]>(
    MOCK.map((r) => ({ ...r })),
  );
  protected readonly query = signal('');
  protected readonly statusFilter = signal<RegistrationStatus | 'ALL'>('ALL');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.rows().filter((r) => {
      if (status !== 'ALL' && r.status !== status) return false;
      if (q.length === 0) return true;
      return (
        r.handle.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q)
      );
    });
  });

  protected readonly counts = computed(() => {
    const all = this.rows();
    return {
      total: all.length,
      pending: all.filter((r) => r.status === 'PENDING').length,
      approved: all.filter((r) => r.status === 'APPROVED').length,
      rejected: all.filter((r) => r.status === 'REJECTED').length,
    };
  });

  protected setFilter(value: RegistrationStatus | 'ALL'): void {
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

  protected trackById(_index: number, row: Registration): string {
    return row.id;
  }

  private update(id: string, status: RegistrationStatus): void {
    this.rows.update((rows) =>
      rows.map((r) => (r.id === id ? { ...r, status } : r)),
    );
  }
}
