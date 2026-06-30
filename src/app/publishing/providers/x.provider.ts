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
 * X (Twitter) API adapter.
 *
 * Auth: OAuth 2.0 with PKCE. Basic plan or higher required for media posts.
 * Scopes: tweet.write, users.read, offline.access (refresh token).
 * Image posts: v1.1 media/upload to attach bytes, then v2 POST /2/tweets
 * with the returned media_id. exchangeCode$ is mocked until the backend
 * token-exchange route is in place.
 */
@Injectable({ providedIn: 'root' })
export class XProvider implements OAuthCapableProvider {
  readonly platform = 'X' as const;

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
      authorizationEndpoint: 'https://twitter.com/i/oauth2/authorize',
      tokenEndpoint: 'https://api.twitter.com/2/oauth2/token',
      clientId: 'DEMO_X_CLIENT_ID',
      redirectUri: `${window.location.origin}/oauth/callback/x`,
      scopes: ['tweet.write', 'users.read', 'offline.access'],
      usePkce: true,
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
          displayName: 'Demo X Account',
          externalUserId: token.accessToken.slice(-12),
          connectedAt: token.obtainedAt,
        });
      }),
    );
  }

  connect$(): Observable<PlatformAccount> {
    return throwError(() => new Error('Use OAuthCoordinator.beginAuthorization for X'));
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
          error: 'Not connected. Connect X before publishing.',
        });
      }
      const postId = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      void post;
      return of<PublishResult>({
        platform: this.platform,
        status: 'SUCCESS',
        postUrl: `https://x.com/buzzer/status/${postId}`,
        error: null,
      }).pipe(delay(400));
    });
  }

  hydrateFromToken(token: OAuthToken): void {
    this.account.set({
      platform: this.platform,
      displayName: 'Demo X Account',
      externalUserId: token.accessToken.slice(-12),
      connectedAt: token.obtainedAt,
    });
  }

  private buildDemoToken(): OAuthToken {
    const now = new Date();
    const expiry = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    return {
      platform: this.platform,
      accessToken: `DEMO_X_${crypto.randomUUID().replace(/-/g, '')}`,
      refreshToken: `DEMO_X_REFRESH_${crypto.randomUUID().replace(/-/g, '')}`,
      tokenType: 'Bearer',
      scope: ['tweet.write', 'users.read', 'offline.access'],
      expiresAt: expiry.toISOString(),
      obtainedAt: now.toISOString(),
    };
  }
}
