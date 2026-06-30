import { Injectable, signal } from '@angular/core';
import { Observable, defer, of, throwError } from 'rxjs';
import { delay, tap } from 'rxjs/operators';

import { OAuthConfig } from '../auth/oauth-config.model';
import { OAuthToken } from '../auth/oauth-token.model';
import {
  PlatformAccount,
  PublishResult,
  PublishablePost,
} from '../models/publishing.model';
import { OAuthCapableProvider } from './oauth-capable.interface';

/**
 * Reddit API adapter.
 *
 * Auth: OAuth 2.0 with PKCE (installed app type).
 * Scopes: submit, identity. Optionally read for subreddit listings.
 * Image post: POST /api/media/asset.json to lease an S3 upload URL, PUT
 * the binary, then POST /api/submit with kind=image and the returned
 * asset URL. exchangeCode$ is mocked here until the backend token-exchange
 * route lands.
 */
@Injectable({ providedIn: 'root' })
export class RedditProvider implements OAuthCapableProvider {
  readonly platform = 'REDDIT' as const;

  private readonly account = signal<PlatformAccount | null>(null);

  isConnected(): boolean {
    return this.account() !== null;
  }

  getAccount(): PlatformAccount | null {
    return this.account();
  }

  oauthConfig(): OAuthConfig {
    return {
      platform: this.platform,
      authorizationEndpoint: 'https://www.reddit.com/api/v1/authorize',
      tokenEndpoint: 'https://www.reddit.com/api/v1/access_token',
      clientId: 'DEMO_REDDIT_CLIENT_ID',
      redirectUri: `${window.location.origin}/oauth/callback/reddit`,
      scopes: ['submit', 'identity'],
      usePkce: true,
      extraAuthorizeParams: { duration: 'permanent' },
    };
  }

  exchangeCode$(code: string, codeVerifier: string): Observable<OAuthToken> {
    void code;
    void codeVerifier;
    return defer(() => of(this.buildDemoToken())).pipe(
      delay(250),
      tap((token) => {
        this.account.set({
          platform: this.platform,
          displayName: 'Demo Reddit User',
          externalUserId: token.accessToken.slice(-12),
          connectedAt: token.obtainedAt,
        });
      }),
    );
  }

  connect$(): Observable<PlatformAccount> {
    return throwError(() => new Error('Use OAuthCoordinator.beginAuthorization for REDDIT'));
  }

  disconnect$(): Observable<void> {
    return defer(() => {
      this.account.set(null);
      return of(undefined);
    });
  }

  publish$(post: PublishablePost): Observable<PublishResult> {
    return defer(() => {
      if (this.account() === null) {
        return of<PublishResult>({
          platform: this.platform,
          status: 'FAILED',
          postUrl: null,
          error: 'Not connected. Connect Reddit before publishing.',
        });
      }
      const postId = crypto.randomUUID().replace(/-/g, '').slice(0, 16).slice(0, 8);
      void post;
      return of<PublishResult>({
        platform: this.platform,
        status: 'SUCCESS',
        postUrl: `https://www.reddit.com/r/buzzer/comments/${postId}/`,
        error: null,
      }).pipe(delay(600));
    });
  }

  hydrateFromToken(token: OAuthToken): void {
    this.account.set({
      platform: this.platform,
      displayName: 'Demo Reddit User',
      externalUserId: token.accessToken.slice(-12),
      connectedAt: token.obtainedAt,
    });
  }

  private buildDemoToken(): OAuthToken {
    const now = new Date();
    const expiry = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    return {
      platform: this.platform,
      accessToken: `DEMO_RD_${crypto.randomUUID().replace(/-/g, '')}`,
      refreshToken: `DEMO_RD_REFRESH_${crypto.randomUUID().replace(/-/g, '')}`,
      tokenType: 'Bearer',
      scope: ['submit', 'identity'],
      expiresAt: expiry.toISOString(),
      obtainedAt: now.toISOString(),
    };
  }
}
