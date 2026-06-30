import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';

import { firstValueFrom } from 'rxjs';

import { OAuthCoordinator } from '../../auth/oauth-coordinator.service';
import { SOCIAL_PLATFORMS, SocialPlatform } from '../../models/publishing.model';
import { PLATFORM_LABEL, PlatformMode, platformMode } from '../../models/platform-mode';
import { isOAuthCapable } from '../../providers/oauth-capable.interface';
import { ProviderRegistry } from '../../providers/provider-registry';
import { ConnectionGuideComponent } from '../connection-guide/connection-guide.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface AccountCard {
  platform: SocialPlatform;
  label: string;
  scopeSummary: string;
  connected: boolean;
  displayName: string | null;
  connectedAt: string | null;
  pending: boolean;
  mode: PlatformMode;
}

const MODE_ORDER: Record<PlatformMode, number> = { REAL: 0, SHARE: 1, DEMO: 2, PENDING: 3 };

const SCOPE_SUMMARY: Record<SocialPlatform, string> = {
  FACEBOOK: 'pages_manage_posts, pages_read_engagement',
  INSTAGRAM: 'instagram_basic, instagram_content_publish',
  LINKEDIN: 'w_member_social, r_liteprofile, openid',
  REDDIT: 'submit, identity',
  WHATSAPP: 'Share link (no OAuth required)',
  X: 'tweet.write, users.read, offline.access',
};


@Component({
  selector: 'app-connected-accounts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ConnectionGuideComponent, TranslatePipe],
  templateUrl: './connected-accounts.component.html',
  styleUrl: './connected-accounts.component.scss',
})
export class ConnectedAccountsComponent {
  private readonly registry = inject(ProviderRegistry);
  private readonly coordinator = inject(OAuthCoordinator);

  readonly changed = output<void>();

  private readonly tick = signal(0);
  protected readonly busy = signal<SocialPlatform | null>(null);
  protected readonly expandedInline = signal<SocialPlatform | null>(null);

  constructor() {
    // Each OAuth connect reloads the SPA, so restore every previously connected
    // provider from stored tokens rather than only the one the callback set.
    void this.coordinator.restoreConnections();
  }

  protected readonly cards = computed<readonly AccountCard[]>(() => {
    this.tick();
    const list = SOCIAL_PLATFORMS.map((platform) => {
      const account = this.registry.get(platform).getAccount();
      const mode = platformMode(platform);
      return {
        platform,
        label: PLATFORM_LABEL[platform],
        scopeSummary: SCOPE_SUMMARY[platform],
        connected: account !== null,
        displayName: account?.displayName ?? null,
        connectedAt: account?.connectedAt ?? null,
        pending: mode === 'PENDING',
        mode,
      };
    });
    return [...list].sort((a, b) => MODE_ORDER[a.mode] - MODE_ORDER[b.mode]);
  });

  protected async onConnect(platform: SocialPlatform): Promise<void> {
    if (this.busy() !== null) {
      return;
    }
    this.busy.set(platform);
    try {
      const provider = this.registry.get(platform);
      if (!isOAuthCapable(provider)) {
        await firstValueFrom(provider.connect$());
      } else if (platformMode(platform) === 'REAL') {
        await this.coordinator.beginAuthorization(platform);
      } else {
        await this.coordinator.connectDirectly(platform);
      }
    } finally {
      this.busy.set(null);
      this.tick.update((v) => v + 1);
      this.changed.emit();
    }
  }

  protected async onDisconnect(platform: SocialPlatform): Promise<void> {
    if (this.busy() !== null) {
      return;
    }
    this.busy.set(platform);
    try {
      await this.coordinator.disconnect(platform);
    } finally {
      this.busy.set(null);
      this.tick.update((v) => v + 1);
      this.changed.emit();
    }
  }

  protected onOpenGuide(platform: SocialPlatform): void {
    this.expandedInline.update((current) => (current === platform ? null : platform));
  }

  protected closeInlineGuide(): void {
    this.expandedInline.set(null);
  }

  expandInline(platform: SocialPlatform): void {
    this.expandedInline.set(platform);
  }

  refresh(): void {
    this.tick.update((v) => v + 1);
  }

  protected trackByPlatform(_index: number, card: AccountCard): SocialPlatform {
    return card.platform;
  }

  protected formatConnectedAt(iso: string | null): string {
    if (iso === null) {
      return '';
    }
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
  }
}
