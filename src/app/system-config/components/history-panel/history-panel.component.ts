import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { formatTimestamp } from '../../../shared/format-timestamp';
import { HistoryEntry } from '../../models/history-entry.model';
import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-history-panel',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './history-panel.component.html',
  styleUrl: './history-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPanelComponent {
  readonly entries = input.required<readonly HistoryEntry[]>();
  readonly loading = input(false);

  private readonly i18n = inject(I18nService);

  protected formatDate(iso: string): string {
    return formatTimestamp(iso);
  }

  protected actionLabel(action: HistoryEntry['action']): string {
    switch (action) {
      case 'create':
      case 'update':
      case 'delete':
      case 'approve':
      case 'reject':
      case 'request':
        return this.i18n.translate(`systemConfig.action.${action}`);
      default:
        return action.charAt(0).toUpperCase() + action.slice(1);
    }
  }

  protected trackById(_index: number, item: HistoryEntry): string {
    return item.id;
  }
}
