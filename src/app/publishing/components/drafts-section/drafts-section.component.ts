import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';

import { PostDraft } from '../../models/post-draft.model';
import { PostDraftService } from '../../services/post-draft.service';
import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-drafts-section',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drafts-section.component.html',
  styleUrl: './drafts-section.component.scss',
})
export class DraftsSectionComponent {
  private readonly draftService = inject(PostDraftService);
  private readonly i18n = inject(I18nService);

  readonly use = output<PostDraft>();

  protected readonly drafts = this.draftService.drafts;

  protected onUse(draft: PostDraft): void {
    this.use.emit(draft);
  }

  protected onDiscard(draft: PostDraft): void {
    this.draftService.removeDraft(draft.id);
  }

  protected formatTime(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString();
  }

  protected sourceLabel(source: PostDraft['source']): string {
    return this.i18n.translate(
      source === 'arena-set' ? 'publishing.drafts.title' : 'publishing.drafts.manual',
    );
  }

  protected trackById(_index: number, draft: PostDraft): string {
    return draft.id;
  }
}
