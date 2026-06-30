import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';

import { SOCIAL_PLATFORMS, SocialPlatform } from '../../models/publishing.model';
import { PLATFORM_LABEL, PlatformMode, platformMode } from '../../models/platform-mode';
import { ProviderRegistry } from '../../providers/provider-registry';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface StripPill {
  platform: SocialPlatform;
  label: string;
  mode: PlatformMode;
  connected: boolean;
}

@Component({
  selector: 'app-connection-status-strip',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connection-status-strip.component.html',
  styleUrl: './connection-status-strip.component.scss',
})
export class ConnectionStatusStripComponent {
  private readonly registry = inject(ProviderRegistry);

  readonly manage = output<void>();

  protected readonly tick = signal(0);

  protected readonly pills = computed<readonly StripPill[]>(() => {
    this.tick();
    return SOCIAL_PLATFORMS.map((platform) => ({
      platform,
      label: PLATFORM_LABEL[platform],
      mode: platformMode(platform),
      connected: this.registry.get(platform).isConnected(),
    }));
  });

  protected readonly summary = computed(() => {
    const list = this.pills();
    const connected = list.filter((pill) => pill.connected).length;
    const total = list.filter((pill) => pill.mode !== 'PENDING').length;
    return { connected, total };
  });

  refresh(): void {
    this.tick.update((v) => v + 1);
  }

  protected onManage(): void {
    this.manage.emit();
  }

  protected trackByPlatform(_index: number, pill: StripPill): SocialPlatform {
    return pill.platform;
  }
}
