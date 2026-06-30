import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type ReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';
type ReportCategory = 'HATE_SPEECH' | 'SPAM' | 'HARASSMENT' | 'NSFW' | 'IMPERSONATION';

interface Report {
  readonly id: string;
  readonly category: ReportCategory;
  readonly reportedHandle: string;
  readonly reporterHandle: string;
  readonly excerpt: string;
  readonly submittedAt: string;
  status: ReportStatus;
}

const MOCK: readonly Report[] = [
  { id: 'rp-3091', category: 'HATE_SPEECH', reportedHandle: '@trolltime', reporterHandle: '@maya.fc', excerpt: 'Slur directed at a player in post-match comment.', submittedAt: '2026-05-17T08:35:00Z', status: 'OPEN' },
  { id: 'rp-3090', category: 'SPAM', reportedHandle: '@bet_winz_999', reporterHandle: '@arena_pro', excerpt: 'Repeated link drops to gambling sites across match threads.', submittedAt: '2026-05-17T07:18:00Z', status: 'OPEN' },
  { id: 'rp-3089', category: 'HARASSMENT', reportedHandle: '@hardcore_fan', reporterHandle: '@nina.l', excerpt: 'Sustained DMs after match thread argument.', submittedAt: '2026-05-17T05:02:00Z', status: 'OPEN' },
  { id: 'rp-3088', category: 'NSFW', reportedHandle: '@goalmachine', reporterHandle: '@sam_99', excerpt: 'Profile banner flagged by image classifier.', submittedAt: '2026-05-16T23:45:00Z', status: 'RESOLVED' },
  { id: 'rp-3087', category: 'IMPERSONATION', reportedHandle: '@al_nasr_official_x', reporterHandle: '@rashid_sport', excerpt: 'Account using club crest, not verified.', submittedAt: '2026-05-16T20:20:00Z', status: 'OPEN' },
  { id: 'rp-3086', category: 'SPAM', reportedHandle: '@crypto_dropz', reporterHandle: '@anil_22', excerpt: 'Pump-and-dump links in three threads.', submittedAt: '2026-05-16T18:11:00Z', status: 'DISMISSED' },
  { id: 'rp-3085', category: 'HARASSMENT', reportedHandle: '@boom_bust', reporterHandle: '@lara.t', excerpt: 'Targeted comments on a referee.', submittedAt: '2026-05-16T14:00:00Z', status: 'RESOLVED' },
];

const CATEGORY_LABEL: Record<ReportCategory, string> = {
  HATE_SPEECH: 'Hate speech',
  SPAM: 'Spam',
  HARASSMENT: 'Harassment',
  NSFW: 'NSFW',
  IMPERSONATION: 'Impersonation',
};

@Component({
  selector: 'app-reporting-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './reporting.page.html',
  styleUrls: ['../shared/admin-page.scss', './reporting.page.scss'],
})
export class ReportingPage {
  protected readonly rows = signal<readonly Report[]>(MOCK.map((r) => ({ ...r })));
  protected readonly query = signal('');
  protected readonly statusFilter = signal<ReportStatus | 'ALL'>('OPEN');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.rows().filter((r) => {
      if (status !== 'ALL' && r.status !== status) return false;
      if (q.length === 0) return true;
      return (
        r.reportedHandle.toLowerCase().includes(q) ||
        r.reporterHandle.toLowerCase().includes(q) ||
        r.excerpt.toLowerCase().includes(q) ||
        CATEGORY_LABEL[r.category].toLowerCase().includes(q)
      );
    });
  });

  protected readonly counts = computed(() => {
    const all = this.rows();
    return {
      open: all.filter((r) => r.status === 'OPEN').length,
      resolved: all.filter((r) => r.status === 'RESOLVED').length,
      dismissed: all.filter((r) => r.status === 'DISMISSED').length,
    };
  });

  protected categoryLabel(category: ReportCategory): string {
    return CATEGORY_LABEL[category];
  }

  protected setFilter(value: ReportStatus | 'ALL'): void {
    this.statusFilter.set(value);
  }

  protected resolve(id: string): void {
    this.update(id, 'RESOLVED');
  }

  protected dismiss(id: string): void {
    this.update(id, 'DISMISSED');
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected trackById(_index: number, row: Report): string {
    return row.id;
  }

  private update(id: string, status: ReportStatus): void {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, status } : r)));
  }
}
