import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

export interface JsonValidity {
  readonly ok: boolean;
  readonly message: string | null;
}

@Component({
  selector: 'app-json-editor',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: './json-editor.component.html',
  styleUrl: './json-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JsonEditorComponent {
  readonly value = input.required<string>();
  readonly readOnly = input(false);
  readonly valueChange = output<string>();
  readonly validityChange = output<JsonValidity>();
  readonly save = output<void>();

  private readonly i18n = inject(I18nService);

  protected readonly draft = signal('');

  protected readonly validity = computed<JsonValidity>(() => {
    const text = this.draft();
    if (text.trim().length === 0) {
      return { ok: false, message: this.i18n.translate('systemConfig.json.empty') };
    }
    try {
      JSON.parse(text);
      return { ok: true, message: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : this.i18n.translate('systemConfig.json.invalid');
      return { ok: false, message };
    }
  });

  constructor() {
    effect(() => {
      this.draft.set(this.value());
    });

    effect(() => {
      this.validityChange.emit(this.validity());
    });
  }

  protected onInput(text: string): void {
    this.draft.set(text);
    this.valueChange.emit(text);
  }

  protected format(): void {
    const current = this.draft();
    try {
      const parsed = JSON.parse(current);
      const pretty = JSON.stringify(parsed, null, 2);
      this.draft.set(pretty);
      this.valueChange.emit(pretty);
    } catch {
      // Invalid JSON cannot be formatted; the validity message already explains why.
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey)) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 's' && !event.shiftKey) {
      event.preventDefault();
      if (!this.readOnly() && this.validity().ok) {
        this.save.emit();
      }
      return;
    }
    if (key === 'f' && event.shiftKey) {
      event.preventDefault();
      if (!this.readOnly() && this.validity().ok) {
        this.format();
      }
    }
  }
}
