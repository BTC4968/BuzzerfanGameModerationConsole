import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../shared/toast/toast.service';

type Severity = 'LOW' | 'MEDIUM' | 'HIGH';
type WordCategory = 'PROFANITY' | 'SLUR' | 'SPAM' | 'POLITICAL';

interface RestrictedWord {
  readonly id: string;
  readonly word: string;
  readonly category: WordCategory;
  readonly severity: Severity;
  readonly addedBy: string;
  readonly addedAt: string;
}

const CATEGORY_LABEL: Record<WordCategory, string> = {
  PROFANITY: 'Profanity',
  SLUR: 'Slur',
  SPAM: 'Spam',
  POLITICAL: 'Political',
};

const MOCK: readonly RestrictedWord[] = [
  { id: 'w-1', word: 'b@stard', category: 'PROFANITY', severity: 'MEDIUM', addedBy: '@asmir.a', addedAt: '2026-05-10T10:00:00Z' },
  { id: 'w-2', word: 'sh!t', category: 'PROFANITY', severity: 'LOW', addedBy: '@asmir.a', addedAt: '2026-05-10T10:01:00Z' },
  { id: 'w-3', word: 'bet365.win', category: 'SPAM', severity: 'HIGH', addedBy: '@rohit.p', addedAt: '2026-05-12T13:24:00Z' },
  { id: 'w-4', word: 'crypto-pump', category: 'SPAM', severity: 'HIGH', addedBy: '@rohit.p', addedAt: '2026-05-12T13:25:00Z' },
  { id: 'w-5', word: '<slur-1>', category: 'SLUR', severity: 'HIGH', addedBy: '@asmir.a', addedAt: '2026-05-13T09:15:00Z' },
  { id: 'w-6', word: '<slur-2>', category: 'SLUR', severity: 'HIGH', addedBy: '@asmir.a', addedAt: '2026-05-13T09:16:00Z' },
  { id: 'w-7', word: 'free-followers', category: 'SPAM', severity: 'MEDIUM', addedBy: '@rohit.p', addedAt: '2026-05-15T17:42:00Z' },
];

@Component({
  selector: 'app-restricted-words-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './restricted-words.page.html',
  styleUrls: ['../shared/admin-page.scss', './restricted-words.page.scss'],
})
export class RestrictedWordsPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly rows = signal<readonly RestrictedWord[]>(MOCK.map((w) => ({ ...w })));
  protected readonly query = signal('');
  protected readonly newWord = signal('');
  protected readonly newCategory = signal<WordCategory>('PROFANITY');
  protected readonly newSeverity = signal<Severity>('MEDIUM');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length === 0) return this.rows();
    return this.rows().filter(
      (r) =>
        r.word.toLowerCase().includes(q) ||
        CATEGORY_LABEL[r.category].toLowerCase().includes(q) ||
        r.addedBy.toLowerCase().includes(q),
    );
  });

  protected readonly counts = computed(() => {
    const all = this.rows();
    return {
      total: all.length,
      high: all.filter((r) => r.severity === 'HIGH').length,
      medium: all.filter((r) => r.severity === 'MEDIUM').length,
      low: all.filter((r) => r.severity === 'LOW').length,
    };
  });

  protected categoryLabel(category: WordCategory): string {
    return CATEGORY_LABEL[category];
  }

  protected severityPillModifier(severity: Severity): string {
    switch (severity) {
      case 'HIGH':
        return 'admin-page__pill--danger';
      case 'MEDIUM':
        return 'admin-page__pill--warn';
      case 'LOW':
        return 'admin-page__pill--success';
    }
  }

  protected add(): void {
    const word = this.newWord().trim();
    if (word.length === 0) return;
    const actor = this.auth.currentUser();
    const next: RestrictedWord = {
      id: `w-${Date.now()}`,
      word,
      category: this.newCategory(),
      severity: this.newSeverity(),
      addedBy: actor?.displayName ?? actor?.email ?? 'Unknown',
      addedAt: new Date().toISOString(),
    };
    this.rows.update((rows) => [next, ...rows]);
    this.newWord.set('');
    this.toast.success(`Added "${word}" to restricted words`);
  }

  protected remove(id: string): void {
    this.rows.update((rows) => rows.filter((r) => r.id !== id));
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  protected trackById(_index: number, row: RestrictedWord): string {
    return row.id;
  }

  protected onCategoryChange(value: string): void {
    this.newCategory.set(value as WordCategory);
  }

  protected onSeverityChange(value: string): void {
    this.newSeverity.set(value as Severity);
  }
}
