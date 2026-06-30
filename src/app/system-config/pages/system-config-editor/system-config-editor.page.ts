import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../auth/auth.service';
import { ConfigSelectorComponent } from '../../components/config-selector/config-selector.component';
import {
  HistoryPanelComponent,
} from '../../components/history-panel/history-panel.component';
import {
  JsonEditorComponent,
  JsonValidity,
} from '../../components/json-editor/json-editor.component';
import { Configuration } from '../../models/configuration.model';
import { HistoryEntry } from '../../models/history-entry.model';
import { ConfigurationApi } from '../../services/configuration-api.service';
import { HistoryApi } from '../../services/history-api.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';
import { I18nService } from '../../../shared/i18n/i18n.service';

type EditorMode = 'view' | 'create' | 'edit';

// Keys are snake_case identifiers: a lowercase letter followed by lowercase
// letters, digits or underscores. Kept in lockstep with the backend rule so a
// rejected key is explained inline instead of failing opaquely on submit.
const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;

@Component({
  selector: 'app-system-config-editor-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    ConfigSelectorComponent,
    JsonEditorComponent,
    HistoryPanelComponent,
    TranslatePipe,
  ],
  templateUrl: './system-config-editor.page.html',
  styleUrl: './system-config-editor.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SystemConfigEditorPage {
  private readonly configApi = inject(ConfigurationApi);
  private readonly historyApi = inject(HistoryApi);
  protected readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  protected readonly configurations = signal<readonly Configuration[]>([]);
  protected readonly selected = signal<Configuration | null>(null);
  protected readonly mode = signal<EditorMode>('view');
  protected readonly jsonText = signal('');
  protected readonly description = signal('');
  protected readonly newKey = signal('');
  protected readonly jsonValidity = signal<JsonValidity>({ ok: false, message: null });
  protected readonly history = signal<readonly HistoryEntry[]>([]);
  protected readonly historyLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly statusMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly hasSelection = computed(() => this.selected() !== null);
  protected readonly isAdmin = this.auth.isAdmin;

  protected readonly keyError = computed(() => {
    if (this.mode() !== 'create') {
      return null;
    }
    const key = this.newKey().trim();
    if (key.length === 0) {
      return null;
    }
    return KEY_PATTERN.test(key)
      ? null
      : 'Use lowercase letters, numbers and underscores only, starting with a letter (e.g. game_settings).';
  });

  // A configuration with an open request is locked until that request is
  // reviewed; the backend rejects a second concurrent change with a 409.
  protected readonly pendingRequest = computed(
    () => this.mode() === 'edit' && this.selected()?.hasPendingRequest === true,
  );

  protected readonly canSubmit = computed(() => {
    if (this.saving() || !this.jsonValidity().ok) {
      return false;
    }
    if (this.mode() === 'create') {
      return KEY_PATTERN.test(this.newKey().trim());
    }
    return this.mode() === 'edit' && !this.pendingRequest();
  });

  protected readonly submitLabel = computed(() =>
    this.mode() === 'create'
      ? this.i18n.translate('systemConfig.createConfig')
      : this.i18n.translate('systemConfig.submitForReview'),
  );

  constructor() {
    this.loadConfigurations();
  }

  protected onSelect(configuration: Configuration): void {
    this.selected.set(configuration);
    this.mode.set('edit');
    this.jsonText.set(this.prettifyOrRaw(configuration.configuration));
    this.description.set(configuration.description);
    this.newKey.set('');
    this.clearMessages();
    this.loadHistory(configuration.id);
  }

  protected startCreate(): void {
    this.selected.set(null);
    this.mode.set('create');
    this.jsonText.set('{\n  \n}');
    this.description.set('');
    this.newKey.set('');
    this.history.set([]);
    this.clearMessages();
  }

  protected cancelCreate(): void {
    this.mode.set('view');
    this.jsonText.set('');
    this.description.set('');
    this.newKey.set('');
    this.clearMessages();
  }

  protected onJsonChange(value: string): void {
    this.jsonText.set(value);
  }

  protected onJsonValidity(validity: JsonValidity): void {
    this.jsonValidity.set(validity);
  }

  protected onDescriptionChange(value: string): void {
    this.description.set(value);
  }

  protected onKeyChange(value: string): void {
    this.newKey.set(value);
  }

  protected submit(): void {
    if (!this.canSubmit()) {
      return;
    }

    this.clearMessages();
    this.saving.set(true);

    const value = this.jsonText();
    const description = this.description();

    if (this.mode() === 'create') {
      const key = this.newKey().trim();
      this.configApi.create$({ key, configuration: value, description }).subscribe({
        next: (created) => {
          this.applyConfiguration(created, (list) => [...list, created]);
          this.statusMessage.set(
            `Configuration "${created.key}" created and submitted for admin review.`,
          );
        },
        error: (error: unknown) => this.handleError(error),
      });
      return;
    }

    const target = this.selected();
    if (!target) {
      this.saving.set(false);
      return;
    }

    // Every edit raises a request now; the live value only changes on approval.
    this.configApi
      .update$(target.id, { configuration: value, description })
      .subscribe({
        next: (updated) => {
          this.applyConfiguration(updated, (list) =>
            list.map((c) => (c.id === updated.id ? updated : c)),
          );
          this.statusMessage.set('Change submitted for admin review.');
        },
        error: (error: unknown) => this.handleError(error),
      });
  }

  private applyConfiguration(
    configuration: Configuration,
    nextList: (list: readonly Configuration[]) => readonly Configuration[],
  ): void {
    this.configurations.update(nextList);
    this.selected.set(configuration);
    this.mode.set('edit');
    this.saving.set(false);
    this.loadHistory(configuration.id);
  }

  protected refreshHistory(): void {
    const target = this.selected();
    if (target) {
      this.loadHistory(target.id);
    }
  }

  private loadConfigurations(): void {
    this.configApi.list$().subscribe({
      next: (list) => this.configurations.set(list),
      error: (error: unknown) => this.handleError(error),
    });
  }

  private loadHistory(configId: string): void {
    this.historyLoading.set(true);
    this.historyApi.forConfig$(configId).subscribe({
      next: (entries) => {
        this.history.set(entries);
        this.historyLoading.set(false);
      },
      error: () => {
        this.history.set([]);
        this.historyLoading.set(false);
      },
    });
  }

  private prettifyOrRaw(raw: string): string {
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  private clearMessages(): void {
    this.statusMessage.set(null);
    this.errorMessage.set(null);
  }

  private handleError(error: unknown): void {
    this.saving.set(false);
    this.errorMessage.set(this.extractErrorMessage(error));
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as unknown;
      if (typeof body === 'string' && body.trim().length > 0) {
        return body;
      }
      if (body && typeof body === 'object') {
        const record = body as Record<string, unknown>;
        const message = record['message'] ?? record['error'];
        if (typeof message === 'string' && message.trim().length > 0) {
          return message;
        }
      }
      if (error.status === 0) {
        return 'Could not reach the server. Check your connection and try again.';
      }
      if (error.status === 409) {
        return 'This conflicts with the current state (the key may already exist, or a change is already pending review).';
      }
      return `Request failed (${error.status}). Please try again.`;
    }
    if (error instanceof Error && error.message.trim().length > 0) {
      return error.message;
    }
    return 'Request failed.';
  }
}
