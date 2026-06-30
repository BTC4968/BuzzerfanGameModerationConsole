import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Locale {
  readonly code: string;
  readonly name: string;
  readonly coverage: number;
  readonly missingKeys: number;
  readonly maintainer: string;
  readonly updatedAt: string;
}

const MOCK: readonly Locale[] = [
  { code: 'en', name: 'English', coverage: 100, missingKeys: 0, maintainer: '@asmir.a', updatedAt: '2026-05-15T10:00:00Z' },
  { code: 'ar', name: 'Arabic', coverage: 92, missingKeys: 28, maintainer: '@rashid_sport', updatedAt: '2026-05-14T16:00:00Z' },
  { code: 'bs', name: 'Bosnian', coverage: 88, missingKeys: 41, maintainer: '@asmir.a', updatedAt: '2026-05-13T11:00:00Z' },
  { code: 'fr', name: 'French', coverage: 74, missingKeys: 89, maintainer: '@lara.t', updatedAt: '2026-05-10T09:00:00Z' },
  { code: 'de', name: 'German', coverage: 71, missingKeys: 99, maintainer: '@goalmachine', updatedAt: '2026-05-08T12:00:00Z' },
  { code: 'hi', name: 'Hindi', coverage: 55, missingKeys: 156, maintainer: '@anil_22', updatedAt: '2026-05-05T18:00:00Z' },
  { code: 'es', name: 'Spanish', coverage: 40, missingKeys: 207, maintainer: '—', updatedAt: '2026-04-22T10:00:00Z' },
];

@Component({
  selector: 'app-translations-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './translations.page.html',
  styleUrls: ['../shared/admin-page.scss', './translations.page.scss'],
})
export class TranslationsPage {
  protected readonly rows = signal<readonly Locale[]>(MOCK.map((l) => ({ ...l })));
  protected readonly query = signal('');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length === 0) return this.rows();
    return this.rows().filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.maintainer.toLowerCase().includes(q),
    );
  });

  protected readonly summary = computed(() => {
    const all = this.rows();
    const totalCoverage = all.reduce((acc, r) => acc + r.coverage, 0);
    return {
      locales: all.length,
      averageCoverage: Math.round(totalCoverage / Math.max(all.length, 1)),
      missingTotal: all.reduce((acc, r) => acc + r.missingKeys, 0),
    };
  });

  protected coveragePill(coverage: number): string {
    if (coverage >= 90) return 'admin-page__pill--success';
    if (coverage >= 65) return 'admin-page__pill--warn';
    return 'admin-page__pill--danger';
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString();
  }

  protected trackByCode(_index: number, row: Locale): string {
    return row.code;
  }
}
