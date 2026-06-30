import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type UserRole = 'USER' | 'MODERATOR' | 'ADMIN';
type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED';

interface UserRow {
  readonly id: string;
  readonly handle: string;
  readonly email: string;
  readonly role: UserRole;
  status: UserStatus;
  readonly country: string;
  readonly lastSeenAt: string;
}

const MOCK: readonly UserRow[] = [
  { id: 'u-001', handle: '@asmir.a', email: 'asmir@buzzer.fan', role: 'ADMIN', status: 'ACTIVE', country: 'BA', lastSeenAt: '2026-05-17T08:50:00Z' },
  { id: 'u-002', handle: '@rohit.p', email: 'rohit@buzzer.fan', role: 'ADMIN', status: 'ACTIVE', country: 'IN', lastSeenAt: '2026-05-17T08:45:00Z' },
  { id: 'u-003', handle: '@fayz.m', email: 'fayz@buzzer.fan', role: 'MODERATOR', status: 'ACTIVE', country: 'AE', lastSeenAt: '2026-05-17T07:30:00Z' },
  { id: 'u-004', handle: '@maya.fc', email: 'maya.fc@outlook.com', role: 'USER', status: 'ACTIVE', country: 'GB', lastSeenAt: '2026-05-17T05:20:00Z' },
  { id: 'u-005', handle: '@goalmachine', email: 'gm@goal.io', role: 'USER', status: 'ACTIVE', country: 'DE', lastSeenAt: '2026-05-16T23:10:00Z' },
  { id: 'u-006', handle: '@trolltime', email: 'trolltime@mail.com', role: 'USER', status: 'SUSPENDED', country: 'US', lastSeenAt: '2026-05-16T18:00:00Z' },
  { id: 'u-007', handle: '@bet_winz_999', email: 'winz@mail.com', role: 'USER', status: 'BANNED', country: 'CY', lastSeenAt: '2026-05-15T11:00:00Z' },
  { id: 'u-008', handle: '@lara.t', email: 'lara.t@protonmail.com', role: 'USER', status: 'ACTIVE', country: 'FR', lastSeenAt: '2026-05-16T20:00:00Z' },
  { id: 'u-009', handle: '@rashid_sport', email: 'rashid@me.com', role: 'USER', status: 'ACTIVE', country: 'AE', lastSeenAt: '2026-05-17T06:30:00Z' },
];

@Component({
  selector: 'app-users-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './users.page.html',
  styleUrls: ['../shared/admin-page.scss', './users.page.scss'],
})
export class UsersPage {
  protected readonly rows = signal<readonly UserRow[]>(MOCK.map((u) => ({ ...u })));
  protected readonly query = signal('');
  protected readonly roleFilter = signal<UserRole | 'ALL'>('ALL');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const role = this.roleFilter();
    return this.rows().filter((r) => {
      if (role !== 'ALL' && r.role !== role) return false;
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
      active: all.filter((u) => u.status === 'ACTIVE').length,
      suspended: all.filter((u) => u.status === 'SUSPENDED').length,
      banned: all.filter((u) => u.status === 'BANNED').length,
    };
  });

  protected setRole(role: UserRole | 'ALL'): void {
    this.roleFilter.set(role);
  }

  protected suspend(id: string): void {
    this.update(id, 'SUSPENDED');
  }

  protected reinstate(id: string): void {
    this.update(id, 'ACTIVE');
  }

  protected ban(id: string): void {
    this.update(id, 'BANNED');
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected trackById(_index: number, row: UserRow): string {
    return row.id;
  }

  protected statusPillModifier(status: UserStatus): string {
    switch (status) {
      case 'ACTIVE':
        return 'admin-page__pill--success';
      case 'SUSPENDED':
        return 'admin-page__pill--warn';
      case 'BANNED':
        return 'admin-page__pill--danger';
    }
  }

  private update(id: string, status: UserStatus): void {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, status } : r)));
  }
}
