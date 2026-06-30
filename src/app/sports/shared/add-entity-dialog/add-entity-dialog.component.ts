import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MemberRole } from '../../models/sport.model';
import { SportsIconComponent } from '../sports-icon/sports-icon.component';
import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

export type EntityKind = 'sport' | 'body' | 'organisation' | 'participant' | 'member';
export type DialogMode = 'add' | 'edit';

export interface EntityDialogInitial {
  readonly name?: string;
  readonly emoji?: string;
  readonly color?: string;
  readonly handle?: string;
  readonly number?: number;
  readonly role?: MemberRole;
  readonly badge?: string | null;
  readonly photo?: string | null;
  readonly isActive?: boolean;
}


export interface AddSportPayload {
  readonly kind: 'sport';
  readonly name: string;
  readonly emoji: string;
  readonly color: string;
}

export interface AddBodyPayload {
  readonly kind: 'body';
  readonly name: string;
  readonly handle: string;
  readonly badge: string | null;
}

export interface AddOrganisationPayload {
  readonly kind: 'organisation';
  readonly name: string;
  readonly handle: string;
  readonly badge: string | null;
}

export interface AddParticipantPayload {
  readonly kind: 'participant';
  readonly name: string;
  readonly handle: string;
  readonly badge: string | null;
}

export interface AddMemberPayload {
  readonly kind: 'member';
  readonly name: string;
  readonly number: number;
  readonly role: MemberRole;
  readonly photo: string | null;
  readonly isActive: boolean;
}


export type AddEntityPayload =
  | AddSportPayload
  | AddBodyPayload
  | AddOrganisationPayload
  | AddParticipantPayload
  | AddMemberPayload;

interface KindCopy {
  readonly title: string;
  readonly subtitle?: string;
  readonly nameLabel: string;
  readonly namePlaceholder: string;
  readonly nameHint: string;
  readonly handleLabel?: string;
  readonly handlePlaceholder?: string;
  readonly handleHint?: string;
}

// nameLabel holds an i18n key (translated in `copy`); placeholders/hints are example
// values kept as-is. handleLabel uses the shared official-handle key.
const COPY: Record<EntityKind, KindCopy> = {
  sport: {
    title: '',
    subtitle: '',
    nameLabel: 'sports.dialog.name.sport',
    namePlaceholder: 'e.g. Volleyball',
    nameHint: '',
  },
  body: {
    title: '',
    subtitle: '',
    nameLabel: 'sports.dialog.name.body',
    namePlaceholder: 'e.g. UEFA',
    nameHint: '',
    handleLabel: 'sports.dialog.officialHandle',
    handlePlaceholder: '@uefa_official',
    handleHint: '',
  },
  organisation: {
    title: '',
    subtitle: '',
    nameLabel: 'sports.dialog.name.organisation',
    namePlaceholder: 'e.g. English Premier League',
    nameHint: '',
    handleLabel: 'sports.dialog.officialHandle',
    handlePlaceholder: '@premierleague',
  },
  participant: {
    title: '',
    subtitle: '',
    nameLabel: 'sports.dialog.name.participant',
    namePlaceholder: 'e.g. Chelsea FC',
    nameHint: '',
    handleLabel: 'sports.dialog.officialHandle',
    handlePlaceholder: '@chelseafc',
    handleHint: '',
  },
  member: {
    title: '',
    subtitle: '',
    nameLabel: 'sports.dialog.name.member',
    namePlaceholder: 'e.g. Cole Palmer',
    nameHint: '',
  },
};

const ROLES: readonly MemberRole[] = [
  'Goalkeeper',
  'Defender',
  'Defender/wing-back',
  'Centre-back',
  'Midfielder',
  'Winger',
  'Forward',
];

@Component({
  selector: 'app-add-entity-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SportsIconComponent, TranslatePipe],
  templateUrl: './add-entity-dialog.component.html',
  styleUrl: './add-entity-dialog.component.scss',
})
export class AddEntityDialogComponent {
  readonly kind = input.required<EntityKind>();
  readonly mode = input<DialogMode>('add');
  readonly initial = input<EntityDialogInitial | null>(null);
  readonly submitted = output<AddEntityPayload>();
  readonly closed = output<void>();

  private readonly i18n = inject(I18nService);

  protected readonly copy = computed(() => {
    const c = COPY[this.kind()];
    return {
      ...c,
      nameLabel: this.i18n.translate(c.nameLabel),
      handleLabel: c.handleLabel ? this.i18n.translate(c.handleLabel) : undefined,
    };
  });
  protected readonly roles = ROLES;

  protected readonly name = signal('');
  protected readonly emoji = signal('');
  protected readonly emojiPickerOpen = signal(false);
  protected readonly emojiDraft = signal('');
  protected readonly color = signal('#2ED368');
  protected readonly handle = signal('');
  protected readonly memberNumber = signal<number | null>(null);
  protected readonly role = signal<MemberRole>('Midfielder');
  protected readonly imageUrl = signal<string | null>(null);
  protected readonly memberIsActive = signal(true);


  protected readonly titleText = computed(() =>
    this.i18n.translate(
      (this.mode() === 'edit' ? 'sports.dialog.edit.' : 'sports.dialog.add.') + this.kind(),
    ),
  );

  protected readonly submitLabel = computed(() => this.i18n.translate('common.save'));
  protected readonly iconChipForeground = computed(() => this.foregroundForHex(this.color()));

  constructor() {
    effect(() => {
      const seed = this.initial();
      if (!seed) return;
      if (seed.name !== undefined) this.name.set(seed.name);
      if (seed.emoji !== undefined) this.emoji.set(seed.emoji);
      if (seed.color !== undefined) this.color.set(seed.color);
      if (seed.handle !== undefined) this.handle.set(seed.handle);
      if (seed.number !== undefined) this.memberNumber.set(seed.number);
      if (seed.role !== undefined) this.role.set(seed.role);
      if (seed.badge !== undefined) this.imageUrl.set(seed.badge);
      if (seed.photo !== undefined) this.imageUrl.set(seed.photo);
      if (seed.isActive !== undefined) this.memberIsActive.set(seed.isActive);

    });
  }

  protected onImagePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') this.imageUrl.set(result);
    };
    reader.readAsDataURL(file);
  }

  protected clearImage(): void {
    this.imageUrl.set(null);
  }

  protected chooseEmoji(): void {
    this.emojiDraft.set(this.emoji().trim());
    this.emojiPickerOpen.set(true);
  }

  protected closeEmojiPicker(): void {
    this.emojiPickerOpen.set(false);
  }

  protected confirmEmoji(): void {
    const value = this.emojiDraft().trim();
    if (value.length === 0) return;
    this.emoji.set(value);
    this.emojiPickerOpen.set(false);
  }

  private foregroundForHex(hex: string): string {
    const normalized = hex.trim();
    const match = /^#?([0-9a-fA-F]{6})$/.exec(normalized);
    if (!match) return '#111111';

    const value = match[1];
    const r = Number.parseInt(value.slice(0, 2), 16);
    const g = Number.parseInt(value.slice(2, 4), 16);
    const b = Number.parseInt(value.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.55 ? '#111111' : '#ffffff';
  }

  protected readonly canSubmit = computed(() => {
    if (this.name().trim().length === 0) return false;
    switch (this.kind()) {
      case 'sport':
        return this.emoji().trim().length > 0 && /^#[0-9a-fA-F]{6}$/.test(this.color().trim());
      case 'body':
      case 'organisation':
      case 'participant':
        return this.handle().trim().length > 0;
      case 'member': {
        const n = this.memberNumber();
        return n !== null && Number.isFinite(n) && n > 0;
      }
    }
  });

  protected onSubmit(): void {
    if (!this.canSubmit()) return;
    const name = this.name().trim();
    switch (this.kind()) {
      case 'sport':
        this.submitted.emit({ kind: 'sport', name, emoji: this.emoji().trim(), color: this.color().trim() });
        break;
      case 'body':
        this.submitted.emit({
          kind: 'body',
          name,
          handle: this.handle().trim(),
          badge: this.imageUrl(),
        });
        break;
      case 'organisation':
        this.submitted.emit({
          kind: 'organisation',
          name,
          handle: this.handle().trim(),
          badge: this.imageUrl(),
        });
        break;
      case 'participant':
        this.submitted.emit({
          kind: 'participant',
          name,
          handle: this.handle().trim(),
          badge: this.imageUrl(),
        });
        break;
      case 'member':
        this.submitted.emit({
          kind: 'member',
          name,
          number: this.memberNumber() ?? 0,
          role: this.role(),
          photo: this.imageUrl(),
          isActive: this.memberIsActive(),
        });
        break;

    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.emojiPickerOpen()) {
      this.closeEmojiPicker();
      return;
    }
    this.closed.emit();
  }
}
