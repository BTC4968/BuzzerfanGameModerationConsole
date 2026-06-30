import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type VideoStatus = 'PUBLISHED' | 'PENDING_REVIEW' | 'TAKEN_DOWN';

interface Video {
  readonly id: string;
  readonly title: string;
  readonly uploader: string;
  readonly durationSec: number;
  readonly views: number;
  readonly uploadedAt: string;
  status: VideoStatus;
}

const MOCK: readonly Video[] = [
  { id: 'vid-001', title: 'Al Nasr vs Al Wasl — Full highlights', uploader: '@arena_pro', durationSec: 372, views: 12480, uploadedAt: '2026-05-17T08:00:00Z', status: 'PUBLISHED' },
  { id: 'vid-002', title: 'Penalty shootout reactions', uploader: '@maya.fc', durationSec: 142, views: 4220, uploadedAt: '2026-05-17T07:00:00Z', status: 'PUBLISHED' },
  { id: 'vid-003', title: 'Locker room — unverified angle', uploader: '@trolltime', durationSec: 88, views: 280, uploadedAt: '2026-05-17T05:30:00Z', status: 'PENDING_REVIEW' },
  { id: 'vid-004', title: 'Match recap with commentary', uploader: '@goalmachine', durationSec: 540, views: 9821, uploadedAt: '2026-05-16T22:00:00Z', status: 'PUBLISHED' },
  { id: 'vid-005', title: 'Fan stadium walk', uploader: '@rashid_sport', durationSec: 215, views: 1880, uploadedAt: '2026-05-16T19:00:00Z', status: 'PUBLISHED' },
  { id: 'vid-006', title: 'Tactical breakdown — final third', uploader: '@lara.t', durationSec: 612, views: 3540, uploadedAt: '2026-05-16T14:00:00Z', status: 'PUBLISHED' },
  { id: 'vid-007', title: 'Suspicious clip flagged by CSAM scan', uploader: '@bet_winz_999', durationSec: 30, views: 0, uploadedAt: '2026-05-16T11:00:00Z', status: 'TAKEN_DOWN' },
];

@Component({
  selector: 'app-videos-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './videos.page.html',
  styleUrls: ['../shared/admin-page.scss', './videos.page.scss'],
})
export class VideosPage {
  protected readonly rows = signal<readonly Video[]>(MOCK.map((v) => ({ ...v })));
  protected readonly query = signal('');
  protected readonly statusFilter = signal<VideoStatus | 'ALL'>('ALL');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.rows().filter((r) => {
      if (status !== 'ALL' && r.status !== status) return false;
      if (q.length === 0) return true;
      return r.title.toLowerCase().includes(q) || r.uploader.toLowerCase().includes(q);
    });
  });

  protected readonly counts = computed(() => {
    const all = this.rows();
    return {
      total: all.length,
      published: all.filter((r) => r.status === 'PUBLISHED').length,
      pending: all.filter((r) => r.status === 'PENDING_REVIEW').length,
      down: all.filter((r) => r.status === 'TAKEN_DOWN').length,
    };
  });

  protected formatDuration(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  protected formatViews(views: number): string {
    if (views >= 1000) return `${(views / 1000).toFixed(1)}k`;
    return String(views);
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected setStatus(value: VideoStatus | 'ALL'): void {
    this.statusFilter.set(value);
  }

  protected approve(id: string): void {
    this.update(id, 'PUBLISHED');
  }

  protected takeDown(id: string): void {
    this.update(id, 'TAKEN_DOWN');
  }

  protected trackById(_index: number, row: Video): string {
    return row.id;
  }

  protected statusPillModifier(status: VideoStatus): string {
    switch (status) {
      case 'PUBLISHED':
        return 'admin-page__pill--success';
      case 'PENDING_REVIEW':
        return 'admin-page__pill--warn';
      case 'TAKEN_DOWN':
        return 'admin-page__pill--danger';
    }
  }

  protected statusLabel(status: VideoStatus): string {
    return status.replace('_', ' ');
  }

  private update(id: string, status: VideoStatus): void {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, status } : r)));
  }
}
