import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Platform = 'iOS' | 'Android' | 'Web';
type DeviceReason = 'MULTI_ACCOUNT' | 'ABUSE' | 'FRAUD' | 'MANUAL';

interface RestrictedDevice {
  readonly id: string;
  readonly deviceId: string;
  readonly platform: Platform;
  readonly reason: DeviceReason;
  readonly blockedBy: string;
  readonly blockedAt: string;
}

const REASON_LABEL: Record<DeviceReason, string> = {
  MULTI_ACCOUNT: 'Multi-account',
  ABUSE: 'Abuse',
  FRAUD: 'Fraud',
  MANUAL: 'Manual',
};

const MOCK: readonly RestrictedDevice[] = [
  { id: 'd-9001', deviceId: 'A1B2-C3D4-E5F6-7890', platform: 'iOS', reason: 'MULTI_ACCOUNT', blockedBy: '@asmir.a', blockedAt: '2026-05-17T06:30:00Z' },
  { id: 'd-9002', deviceId: '9F8E-7D6C-5B4A-3210', platform: 'Android', reason: 'ABUSE', blockedBy: '@asmir.a', blockedAt: '2026-05-17T05:11:00Z' },
  { id: 'd-9003', deviceId: 'web-fp-2c91-aaae', platform: 'Web', reason: 'FRAUD', blockedBy: '@rohit.p', blockedAt: '2026-05-16T22:00:00Z' },
  { id: 'd-9004', deviceId: 'A1B2-1111-AAAA-2222', platform: 'iOS', reason: 'MANUAL', blockedBy: '@rohit.p', blockedAt: '2026-05-16T18:25:00Z' },
  { id: 'd-9005', deviceId: 'BCDE-FACE-D00D-1111', platform: 'Android', reason: 'MULTI_ACCOUNT', blockedBy: '@asmir.a', blockedAt: '2026-05-16T11:48:00Z' },
];

@Component({
  selector: 'app-restricted-devices-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './restricted-devices.page.html',
  styleUrls: ['../shared/admin-page.scss', './restricted-devices.page.scss'],
})
export class RestrictedDevicesPage {
  protected readonly rows = signal<readonly RestrictedDevice[]>(MOCK.map((d) => ({ ...d })));
  protected readonly query = signal('');
  protected readonly platformFilter = signal<Platform | 'ALL'>('ALL');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const platform = this.platformFilter();
    return this.rows().filter((r) => {
      if (platform !== 'ALL' && r.platform !== platform) return false;
      if (q.length === 0) return true;
      return (
        r.deviceId.toLowerCase().includes(q) ||
        r.blockedBy.toLowerCase().includes(q) ||
        REASON_LABEL[r.reason].toLowerCase().includes(q)
      );
    });
  });

  protected readonly counts = computed(() => {
    const all = this.rows();
    return {
      total: all.length,
      ios: all.filter((r) => r.platform === 'iOS').length,
      android: all.filter((r) => r.platform === 'Android').length,
      web: all.filter((r) => r.platform === 'Web').length,
    };
  });

  protected reasonLabel(reason: DeviceReason): string {
    return REASON_LABEL[reason];
  }

  protected setPlatform(value: Platform | 'ALL'): void {
    this.platformFilter.set(value);
  }

  protected unblock(id: string): void {
    this.rows.update((rows) => rows.filter((r) => r.id !== id));
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected trackById(_index: number, row: RestrictedDevice): string {
    return row.id;
  }
}
