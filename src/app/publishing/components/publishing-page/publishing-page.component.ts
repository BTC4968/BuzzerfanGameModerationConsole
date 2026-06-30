import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  ViewChild,
  signal,
} from '@angular/core';

import { SocialPlatform } from '../../models/publishing.model';
import { PostDraft } from '../../models/post-draft.model';
import { ConnectedAccountsComponent } from '../connected-accounts/connected-accounts.component';
import {
  ConnectionStatusStripComponent,
} from '../connection-status-strip/connection-status-strip.component';
import { DraftsSectionComponent } from '../drafts-section/drafts-section.component';
import { PublishComposerComponent } from '../publish-composer/publish-composer.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-publishing-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PublishComposerComponent,
    ConnectedAccountsComponent,
    ConnectionStatusStripComponent,
    DraftsSectionComponent,
    TranslatePipe,
  ],
  templateUrl: './publishing-page.component.html',
  styleUrl: './publishing-page.component.scss',
})
export class PublishingPageComponent {
  @ViewChild(ConnectionStatusStripComponent)
  private strip?: ConnectionStatusStripComponent;

  @ViewChild(ConnectedAccountsComponent)
  private accounts?: ConnectedAccountsComponent;

  @ViewChild(PublishComposerComponent)
  private composer?: PublishComposerComponent;

  protected readonly modalOpen = signal(false);

  protected openModal(): void {
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
  }

  protected onShowGuideFromComposer(platform: SocialPlatform): void {
    this.modalOpen.set(true);
    queueMicrotask(() => this.accounts?.expandInline(platform));
  }

  protected onAccountsChanged(): void {
    this.strip?.refresh();
  }

  protected onUseDraft(draft: PostDraft): void {
    this.composer?.prefillFromDraft(draft);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.modalOpen()) {
      this.closeModal();
    }
  }
}
