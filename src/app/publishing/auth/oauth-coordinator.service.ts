import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SocialPlatform } from '../models/publishing.model';
import { ProviderRegistry } from '../providers/provider-registry';
import { OAuthCapableProvider, isOAuthCapable } from '../providers/oauth-capable.interface';
import { EncryptedTokenStorage } from './encrypted-token-storage.service';
import { OAuthFlowService } from './oauth-flow.service';
import { OAuthToken } from './oauth-token.model';

/**
 * Single entry point for "connect this platform" and "finish the callback".
 * Adapters that implement OAuthCapableProvider get plugged in via the
 * ProviderRegistry; this coordinator owns the redirect + token-persist seam.
 */
@Injectable({ providedIn: 'root' })
export class OAuthCoordinator {
  private readonly registry = inject(ProviderRegistry);
  private readonly flow = inject(OAuthFlowService);
  private readonly storage = inject(EncryptedTokenStorage);

  async beginAuthorization(platform: SocialPlatform, returnTo = '/publishing'): Promise<void> {
    const provider = this.requireOAuthProvider(platform);
    const url = await this.flow.startAuthorization(provider.oauthConfig(), returnTo);
    window.location.assign(url);
  }

  async completeAuthorization(
    platform: SocialPlatform,
    code: string,
    state: string,
  ): Promise<void> {
    const provider = this.requireOAuthProvider(platform);
    const pending = this.flow.consumePending(platform, state);
    const token = await firstValueFrom(provider.exchangeCode$(code, pending.codeVerifier));
    await firstValueFrom(this.storage.save$(token));
    await this.replicateMetaToken(platform, token);
  }

  /**
   * Facebook and Instagram share a single Meta app and a single underlying
   * access token. After either platform's authorization completes, mirror the
   * token to the sibling so both cards flip to Connected without a second
   * authorize round-trip (which Meta would treat as a replacement and use to
   * revoke the previous token).
   */
  private async replicateMetaToken(
    sourcePlatform: SocialPlatform,
    token: OAuthToken,
  ): Promise<void> {
    const siblingMap: Partial<Record<SocialPlatform, SocialPlatform>> = {
      FACEBOOK: 'INSTAGRAM',
      INSTAGRAM: 'FACEBOOK',
    };
    const sibling = siblingMap[sourcePlatform];
    if (sibling === undefined) {
      return;
    }
    const siblingToken: OAuthToken = { ...token, platform: sibling };
    await firstValueFrom(this.storage.save$(siblingToken));
    const siblingProvider = this.registry.get(sibling) as { hydrateFromToken?: (t: OAuthToken) => void };
    siblingProvider.hydrateFromToken?.(siblingToken);
  }

  /**
   * Skips the redirect leg for local demos and self-hosted previews where
   * the FB / IG / X dev portals don't yet trust our deployed redirect URI.
   * Calls the adapter's exchange directly with a placeholder code, persists
   * the resulting token, and hydrates the in-memory account signal so the
   * UI flips to "connected" without leaving the page.
   */
  /**
   * Rehydrates in-memory connection state from stored tokens. Each OAuth
   * connect is a full-page redirect that reloads the SPA and clears every
   * provider's in-memory account, so on load we restore all previously
   * connected providers from storage, not just the one the callback set.
   */
  async restoreConnections(): Promise<void> {
    const tokens = await firstValueFrom(this.storage.list$());
    for (const token of tokens) {
      const provider = this.registry.get(token.platform) as {
        hydrateFromToken?: (t: OAuthToken) => void;
      };
      provider.hydrateFromToken?.(token);
    }
  }

  async connectDirectly(platform: SocialPlatform): Promise<void> {
    const provider = this.requireOAuthProvider(platform);
    const token = await firstValueFrom(provider.exchangeCode$('demo-code', 'demo-verifier'));
    await firstValueFrom(this.storage.save$(token));
    await this.replicateMetaToken(platform, token);
  }

  async disconnect(platform: SocialPlatform): Promise<void> {
    const provider = this.registry.get(platform);
    await firstValueFrom(provider.disconnect$());
    await firstValueFrom(this.storage.remove$(platform));
  }

  private requireOAuthProvider(platform: SocialPlatform): OAuthCapableProvider {
    const provider = this.registry.get(platform);
    if (!isOAuthCapable(provider)) {
      throw new Error(`Provider ${platform} does not implement OAuthCapableProvider`);
    }
    return provider;
  }
}
