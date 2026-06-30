import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  PublishResult,
  PublishablePost,
  SOCIAL_PLATFORMS,
  SocialPlatform,
} from '../../models/publishing.model';
import { ProviderRegistry } from '../../providers/provider-registry';
import { PublishingService } from '../../services/publishing.service';
import { FilePickerComponent } from '../file-picker/file-picker.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface PlatformOption {
  platform: SocialPlatform;
  label: string;
  selectable: boolean;
  reason: string | null;
}

const PLATFORM_LABEL: Record<SocialPlatform, string> = {
  FACEBOOK: 'Facebook Page',
  INSTAGRAM: 'Instagram Business',
  LINKEDIN: 'LinkedIn',
  REDDIT: 'Reddit',
  WHATSAPP: 'WhatsApp',
  X: 'X (Twitter)',
};

const PUBLISHABLE_PLATFORMS: readonly SocialPlatform[] = [
  'FACEBOOK',
  'INSTAGRAM',
  'LINKEDIN',
  'REDDIT',
  'WHATSAPP',
  'X',
];

/**
 * Manual publish flow for the demo path. Pairs the file picker with the
 * platform-selection rail and the Publish button, then fans out via
 * PublishingService. Sits on /publishing alongside ConnectedAccounts until
 * Fayz's Arena Set image-generation flow takes over the same publish call.
 */
@Component({
  selector: 'app-publish-composer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, FilePickerComponent, TranslatePipe],
  templateUrl: './publish-composer.component.html',
  styleUrl: './publish-composer.component.scss',
})
export class PublishComposerComponent {
  private readonly publishing = inject(PublishingService);
  private readonly registry = inject(ProviderRegistry);

  readonly showGuide = output<SocialPlatform>();

  readonly imageFile = signal<File | null>(null);
  readonly caption = signal('Match day! Furšan Hispanija vs Royal FC, 19:00 CET.');
  readonly hashtags = signal('football, matchday, buzzer');
  readonly altText = signal('Match poster showing both teams\' crests and kickoff time.');

  protected readonly selectedPlatforms = signal<ReadonlySet<SocialPlatform>>(
    new Set<SocialPlatform>(),
  );

  protected readonly publishing$ = signal(false);
  protected readonly results = signal<readonly PublishResult[]>([]);
  protected readonly tick = signal(0);

  protected readonly platformOptions = computed<readonly PlatformOption[]>(() => {
    this.tick();
    return SOCIAL_PLATFORMS.map((platform) => {
      const provider = this.registry.get(platform);
      const connected = provider.isConnected();
      const supported = PUBLISHABLE_PLATFORMS.includes(platform);
      const reason = !supported
        ? 'Pending platform approval'
        : !connected
          ? 'Not connected'
          : null;
      return {
        platform,
        label: PLATFORM_LABEL[platform],
        selectable: supported && connected,
        reason,
      };
    });
  });

  protected readonly canPublish = computed(() => {
    return (
      !this.publishing$() &&
      this.imageFile() !== null &&
      this.selectedPlatforms().size > 0
    );
  });

  protected onFileSelected(file: File): void {
    this.imageFile.set(file);
    this.results.set([]);
  }

  protected onFileCleared(): void {
    this.imageFile.set(null);
    this.results.set([]);
  }

  /**
   * Called by the parent page when a draft from Arena Set is selected.
   * Wraps the blob into a File so the existing file picker shows the
   * thumbnail, and prefills caption / hashtags / altText if the draft has
   * them.
   */
  prefillFromDraft(draft: { imageBlob: Blob; caption: string; hashtags: readonly string[]; altText: string }): void {
    const file = new File([draft.imageBlob], `arena-set-${Date.now()}.png`, {
      type: draft.imageBlob.type || 'image/png',
    });
    this.imageFile.set(file);
    if (draft.caption) this.caption.set(draft.caption);
    if (draft.hashtags.length > 0) this.hashtags.set(draft.hashtags.join(', '));
    if (draft.altText) this.altText.set(draft.altText);
    this.results.set([]);
  }

  protected onTogglePlatform(platform: SocialPlatform, checked: boolean): void {
    const next = new Set(this.selectedPlatforms());
    if (checked) {
      next.add(platform);
    } else {
      next.delete(platform);
    }
    this.selectedPlatforms.set(next);
  }

  protected isSelected(platform: SocialPlatform): boolean {
    return this.selectedPlatforms().has(platform);
  }

  protected onRefreshState(): void {
    this.tick.update((v) => v + 1);
  }

  protected onPublish(): void {
    const file = this.imageFile();
    if (file === null || !this.canPublish()) {
      return;
    }

    const post: PublishablePost = {
      imageBlob: file,
      caption: this.caption().trim(),
      hashtags: this.parseHashtags(this.hashtags()),
      altText: this.altText().trim(),
    };

    const platforms = Array.from(this.selectedPlatforms());
    this.publishing$.set(true);
    this.results.set([]);

    this.publishing.publishToPlatforms$(post, platforms).subscribe({
      next: (results) => {
        this.results.set(results);
        this.publishing$.set(false);
      },
      error: () => {
        this.publishing$.set(false);
      },
    });
  }

  protected platformLabel(platform: SocialPlatform): string {
    return PLATFORM_LABEL[platform];
  }

  protected onShowGuide(platform: SocialPlatform): void {
    this.showGuide.emit(platform);
  }

  protected friendlyHint(platform: SocialPlatform, error: string | null): string | null {
    if (error === null) return null;
    const lower = error.toLowerCase();
    if (platform === 'INSTAGRAM' && lower.includes('instagram business')) {
      return 'Your Facebook account does not have an Instagram Business linked to a Page yet. Open the setup guide for the two steps to fix it.';
    }
    if (platform === 'FACEBOOK' && lower.includes('no facebook pages')) {
      return 'You need to admin a Facebook Page first — Graph API cannot post to personal profiles. The setup guide explains how to create one.';
    }
    if (platform === 'LINKEDIN' && lower.includes('stub')) {
      return 'LinkedIn publishing is intentionally stubbed while we wait on a non-production Company Page. Connect works for real.';
    }
    return null;
  }

  private parseHashtags(value: string): readonly string[] {
    return value
      .split(/[,\s]+/)
      .map((tag) => tag.replace(/^#+/, '').trim())
      .filter((tag) => tag.length > 0);
  }
}
