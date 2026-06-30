import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type RewardStatus = 'EARNED' | 'PAYABLE' | 'PAID' | 'INELIGIBLE';

interface Referral {
  readonly id: string;
  readonly code: string;
  readonly referrer: string;
  readonly referredCount: number;
  readonly rewardCredits: number;
  readonly createdAt: string;
  rewardStatus: RewardStatus;
}

const MOCK: readonly Referral[] = [
  { id: 'rf-001', code: 'MAYA-FC-2026', referrer: '@maya.fc', referredCount: 14, rewardCredits: 140, createdAt: '2026-04-12T10:00:00Z', rewardStatus: 'PAYABLE' },
  { id: 'rf-002', code: 'GOAL-MACH', referrer: '@goalmachine', referredCount: 8, rewardCredits: 80, createdAt: '2026-04-22T14:30:00Z', rewardStatus: 'EARNED' },
  { id: 'rf-003', code: 'RASHID-AE', referrer: '@rashid_sport', referredCount: 22, rewardCredits: 220, createdAt: '2026-03-30T09:15:00Z', rewardStatus: 'PAID' },
  { id: 'rf-004', code: 'NINA-BA-1', referrer: '@nina.l', referredCount: 3, rewardCredits: 30, createdAt: '2026-05-02T18:00:00Z', rewardStatus: 'EARNED' },
  { id: 'rf-005', code: 'BUZZER-PRO', referrer: '@arena_pro', referredCount: 41, rewardCredits: 410, createdAt: '2026-02-18T11:00:00Z', rewardStatus: 'PAID' },
  { id: 'rf-006', code: 'BET-WIN-X9', referrer: '@bet_winz_999', referredCount: 0, rewardCredits: 0, createdAt: '2026-05-10T12:00:00Z', rewardStatus: 'INELIGIBLE' },
];

@Component({
  selector: 'app-referrals-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './referrals.page.html',
  styleUrls: ['../shared/admin-page.scss', './referrals.page.scss'],
})
export class ReferralsPage {
  protected readonly rows = signal<readonly Referral[]>(MOCK.map((r) => ({ ...r })));
  protected readonly query = signal('');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length === 0) return this.rows();
    return this.rows().filter(
      (r) => r.code.toLowerCase().includes(q) || r.referrer.toLowerCase().includes(q),
    );
  });

  protected readonly totals = computed(() => {
    const all = this.rows();
    return {
      codes: all.length,
      referrals: all.reduce((acc, r) => acc + r.referredCount, 0),
      payableCredits: all
        .filter((r) => r.rewardStatus === 'PAYABLE')
        .reduce((acc, r) => acc + r.rewardCredits, 0),
      paidCredits: all
        .filter((r) => r.rewardStatus === 'PAID')
        .reduce((acc, r) => acc + r.rewardCredits, 0),
    };
  });

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString();
  }

  protected payOut(id: string): void {
    this.rows.update((rows) =>
      rows.map((r) =>
        r.id === id && r.rewardStatus === 'PAYABLE' ? { ...r, rewardStatus: 'PAID' } : r,
      ),
    );
  }

  protected trackById(_index: number, row: Referral): string {
    return row.id;
  }

  protected statusPillModifier(status: RewardStatus): string {
    switch (status) {
      case 'EARNED':
        return '';
      case 'PAYABLE':
        return 'admin-page__pill--warn';
      case 'PAID':
        return 'admin-page__pill--success';
      case 'INELIGIBLE':
        return 'admin-page__pill--danger';
    }
  }
}
