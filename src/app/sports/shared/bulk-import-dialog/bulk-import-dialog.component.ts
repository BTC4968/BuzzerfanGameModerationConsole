import { ChangeDetectionStrategy, Component, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MemberRole } from '../../models/sport.model';
import { AddEntityPayload, EntityKind } from '../add-entity-dialog/add-entity-dialog.component';
import { SportsIconComponent } from '../sports-icon/sports-icon.component';
import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

export interface ParsedRow {
  readonly index: number;
  readonly raw: string;
  readonly payload: AddEntityPayload | null;
  readonly error: string | null;
  readonly preview: readonly string[];
}

interface KindCopy {
  readonly title: string;
  readonly hint: string;
  readonly placeholder: string;
  readonly columns: readonly string[];
}

// title and columns hold i18n keys (translated in `copy`); hint and placeholder are
// format guidance / example data kept as-is.
const COPY: Record<EntityKind, KindCopy> = {
  sport: {
    title: 'sports.bulk.title.sport',
    hint: 'One per line: name, emoji, hex color. Emoji and color are optional (default 🏆 / #2ED368).',
    placeholder: 'Volleyball, 🏐, #ff5577\nBoxing, 🥊\nDarts',
    columns: ['#', 'sports.bulk.col.name', 'sports.bulk.col.emoji', 'sports.bulk.col.color', 'sports.bulk.col.status'],
  },
  body: {
    title: 'sports.bulk.title.body',
    hint: 'One per line: name, handle. Handle is optional but recommended.',
    placeholder: 'OFC, @ofcfootball\nCAF, @caf_online\nNorth American Soccer Federation',
    columns: ['#', 'sports.bulk.col.name', 'sports.bulk.col.handle', 'sports.bulk.col.status'],
  },
  organisation: {
    title: 'sports.bulk.title.organisation',
    hint: 'One per line: name, handle. Handle is optional but recommended.',
    placeholder: 'La Liga, @laliga\nSerie A, @seriea\nBundesliga',
    columns: ['#', 'sports.bulk.col.name', 'sports.bulk.col.handle', 'sports.bulk.col.status'],
  },
  participant: {
    title: 'sports.bulk.title.participant',
    hint: 'One per line: name, handle. Handle is optional but recommended.',
    placeholder: 'Real Madrid, @realmadrid\nFC Barcelona, @fcbarcelona\nAtletico Madrid',
    columns: ['#', 'sports.bulk.col.name', 'sports.bulk.col.handle', 'sports.bulk.col.status'],
  },
  member: {
    title: 'sports.bulk.title.member',
    hint: 'One per line: name, squad number, role. Role defaults to Midfielder.',
    placeholder: 'Vinicius Junior, 7, Winger\nJude Bellingham, 5, Midfielder\nThibaut Courtois, 1, Goalkeeper',
    columns: ['#', 'sports.bulk.col.name', 'sports.bulk.col.number', 'sports.bulk.col.role', 'sports.bulk.col.status'],
  },
};

const ROLE_LOOKUP: Record<string, MemberRole> = {
  goalkeeper: 'Goalkeeper',
  gk: 'Goalkeeper',
  defender: 'Defender',
  def: 'Defender',
  'wing-back': 'Defender/wing-back',
  'wing back': 'Defender/wing-back',
  'wingback': 'Defender/wing-back',
  'defender/wing-back': 'Defender/wing-back',
  'centre-back': 'Centre-back',
  'center-back': 'Centre-back',
  cb: 'Centre-back',
  midfielder: 'Midfielder',
  mid: 'Midfielder',
  winger: 'Winger',
  forward: 'Forward',
  fw: 'Forward',
  striker: 'Forward',
};

@Component({
  selector: 'app-bulk-import-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SportsIconComponent, TranslatePipe],
  templateUrl: './bulk-import-dialog.component.html',
  styleUrl: './bulk-import-dialog.component.scss',
})
export class BulkImportDialogComponent {
  readonly kind = input.required<EntityKind>();
  readonly imported = output<readonly AddEntityPayload[]>();
  readonly closed = output<void>();

  private readonly i18n = inject(I18nService);

  protected readonly raw = signal('');

  protected readonly copy = computed(() => {
    const c = COPY[this.kind()];
    return {
      ...c,
      title: this.i18n.translate(c.title),
      columns: c.columns.map((col) => this.i18n.translate(col)),
    };
  });

  protected readonly rows = computed<readonly ParsedRow[]>(() => {
    const lines = this.raw().split(/\r?\n/);
    const out: ParsedRow[] = [];
    let n = 0;
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length === 0 || trimmed.startsWith('#')) continue;
      n += 1;
      out.push(parseLine(trimmed, this.kind(), n));
    }
    return out;
  });

  protected readonly validCount = computed(() => this.rows().filter((r) => r.payload).length);
  protected readonly errorCount = computed(() => this.rows().filter((r) => r.error).length);

  protected readonly canImport = computed(
    () => this.validCount() > 0 && this.errorCount() === 0,
  );

  protected onImport(): void {
    if (!this.canImport()) return;
    const payloads: AddEntityPayload[] = [];
    for (const row of this.rows()) {
      if (row.payload) payloads.push(row.payload);
    }
    this.imported.emit(payloads);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.closed.emit();
  }
}

function splitFields(line: string): readonly string[] {
  return line.split(',').map((cell) => cell.trim());
}

function parseLine(line: string, kind: EntityKind, index: number): ParsedRow {
  const cells = splitFields(line);
  const name = cells[0] ?? '';
  if (name.length === 0) {
    return { index, raw: line, payload: null, error: 'Name is required.', preview: [name] };
  }

  switch (kind) {
    case 'sport': {
      const emoji = cells[1] && cells[1].length > 0 ? cells[1] : '🏆';
      const color = cells[2] && cells[2].length > 0 ? cells[2] : '#2ED368';
      if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
        return {
          index,
          raw: line,
          payload: null,
          error: `Color "${color}" is not a 6-digit hex.`,
          preview: [name, emoji, color],
        };
      }
      return {
        index,
        raw: line,
        payload: { kind: 'sport', name, emoji, color },
        error: null,
        preview: [name, emoji, color],
      };
    }
    case 'body':
    case 'organisation':
    case 'participant': {
      const handle = cells[1] ?? '';
      const finalHandle = handle.length > 0 ? handle : `@${slug(name)}`;
      return {
        index,
        raw: line,
        payload: { kind, name, handle: finalHandle, badge: null },
        error: null,
        preview: [name, finalHandle],
      };
    }
    case 'member': {
      const numCell = cells[1] ?? '';
      const number = Number.parseInt(numCell, 10);
      if (!Number.isFinite(number) || number <= 0) {
        return {
          index,
          raw: line,
          payload: null,
          error: 'Squad number must be a positive integer.',
          preview: [name, numCell, cells[2] ?? ''],
        };
      }
      const roleCell = (cells[2] ?? '').toLowerCase();
      const role: MemberRole = ROLE_LOOKUP[roleCell] ?? 'Midfielder';
      return {
        index,
        raw: line,
        payload: { kind: 'member', name, number, role, photo: null, isActive: true },
        error: null,
        preview: [name, String(number), role],
      };
    }
  }
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 24) || 'team'
  );
}
