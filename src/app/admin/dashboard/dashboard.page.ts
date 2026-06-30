import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

type ActivityKind = 'REGISTRATION' | 'REPORT' | 'PUBLISH' | 'MATCH' | 'DEVICE_BLOCK';

interface KpiTile {
  readonly label: string;
  readonly value: string;
  readonly delta: string;
  readonly trend: 'up' | 'down' | 'flat';
}

interface ActivityRow {
  readonly id: string;
  readonly kind: ActivityKind;
  readonly title: string;
  readonly actor: string;
  readonly at: string;
}

const KIND_LABEL: Record<ActivityKind, string> = {
  REGISTRATION: 'Registration',
  REPORT: 'Report',
  PUBLISH: 'Publish',
  MATCH: 'Live match',
  DEVICE_BLOCK: 'Device block',
};

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
  styleUrls: ['../shared/admin-page.scss', './dashboard.page.scss'],
})
export class DashboardPage {
  protected readonly tiles = signal<readonly KpiTile[]>([
    { label: 'Daily active users', value: '12,420', delta: '+4.2%', trend: 'up' },
    { label: 'Sign-ups today', value: '184', delta: '+12', trend: 'up' },
    { label: 'Open reports', value: '23', delta: '-7', trend: 'down' },
    { label: 'Posts published', value: '1,089', delta: '+1.1%', trend: 'up' },
    { label: 'Live matches', value: '4', delta: '0', trend: 'flat' },
    { label: 'Restricted devices', value: '37', delta: '+2', trend: 'up' },
  ]);

  protected readonly activity = signal<readonly ActivityRow[]>([
    { id: 'a-1', kind: 'REPORT', title: 'Open report: hate speech on @trolltime', actor: '@maya.fc', at: '2026-05-17T08:35:00Z' },
    { id: 'a-2', kind: 'REGISTRATION', title: 'New sign-up @anil_22 (IN) awaiting review', actor: 'system', at: '2026-05-17T08:14:00Z' },
    { id: 'a-3', kind: 'PUBLISH', title: 'Arena Set: ADNOC Pro League matchday post published to Facebook Page', actor: '@rohit.p', at: '2026-05-17T07:50:00Z' },
    { id: 'a-4', kind: 'MATCH', title: 'Live match started: Al Nasr SC vs Al Wasl SC', actor: 'system', at: '2026-05-17T07:30:00Z' },
    { id: 'a-5', kind: 'DEVICE_BLOCK', title: 'Device A1B2-C3D4-E5F6-7890 blocked for multi-account', actor: '@asmir.a', at: '2026-05-17T06:30:00Z' },
    { id: 'a-6', kind: 'REPORT', title: 'Resolved harassment report on @boom_bust', actor: '@asmir.a', at: '2026-05-16T14:00:00Z' },
    { id: 'a-7', kind: 'PUBLISH', title: 'Cross-posted match preview to Instagram Business', actor: '@rohit.p', at: '2026-05-16T12:18:00Z' },
    { id: 'a-8', kind: 'REGISTRATION', title: 'Approved @maya.fc (GB)', actor: '@asmir.a', at: '2026-05-16T22:30:00Z' },
  ]);

  protected readonly recentCount = computed(() => this.activity().length);

  protected kindLabel(kind: ActivityKind): string {
    return KIND_LABEL[kind];
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected trackById(_index: number, row: ActivityRow): string {
    return row.id;
  }

  protected trackByLabel(_index: number, tile: KpiTile): string {
    return tile.label;
  }
}
