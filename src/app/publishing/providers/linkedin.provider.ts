import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, defer, of, throwError } from 'rxjs';
import { delay, map } from 'rxjs/operators';

import { OAUTH_PUBLIC_CONFIG } from '../../../environments/oauth-public-config';
import { PUBLISHING_API_BASE_URL } from '../config/api.config';
import { OAuthConfig } from '../auth/oauth-config.model';
import { OAuthToken } from '../auth/oauth-token.model';
import {
  PlatformAccount,
  PublishResult,
  PublishablePost,
} from '../models/publishing.model';
import { OAuthCapableProvider } from './oauth-capable.interface';

interface BackendTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  // Resolved server-side: LinkedIn's userinfo API is not browser-callable (CORS).
  accountId?: string;
  accountName?: string;
}

const LINKEDIN_SCOPES = ['openid', 'profile', 'email', 'w_member_social'];

/**
 * LinkedIn API adapter.
 *
 * Real OAuth via the backend `/api/oauth/token` endpoint, account hydration
 * via `/v2/userinfo` (OpenID Connect). publish$ is intentionally guarded to
 * the demo path: Asmir explicitly asked that the linked Buzzer Fan Company
 * page never receive real test posts, so we keep the auth flow real but
 * return a synthesized SUCCESS for the publish call until a separate test
 * page is wired up.
 */
@Injectable({ providedIn: 'root' })
export class LinkedinProvider implements OAuthCapableProvider {
  readonly platform = 'LINKEDIN' as const;
  private readonly http = inject(HttpClient);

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
      authorizationEndpoint: 'https://www.linkedin.com/oauth/v2/authorization',
      tokenEndpoint: 'https://www.linkedin.com/oauth/v2/accessToken',
      clientId: OAUTH_PUBLIC_CONFIG.linkedin.clientId,
      redirectUri: `${window.location.origin}/oauth/callback/linkedin`,
      scopes: LINKEDIN_SCOPES,
      usePkce: false,
    };
  }

  exchangeCode$(code: string, codeVerifier: string): Observable<OAuthToken> {
    const config = this.oauthConfig();

    return this.http
      .post<BackendTokenResponse>(`${PUBLISHING_API_BASE_URL}/api/oauth/token`, {
        platform: this.platform,
        code,
        redirectUri: config.redirectUri,
        codeVerifier,
      })
      .pipe(
        map((tokenResp) => {
          const now = new Date();
          const expiry = tokenResp.expiresIn
            ? new Date(now.getTime() + tokenResp.expiresIn * 1000).toISOString()
            : null;
          const token: OAuthToken = {
            platform: this.platform,
            accessToken: tokenResp.accessToken,
            refreshToken: null,
            tokenType: tokenResp.tokenType ?? 'Bearer',
            scope: config.scopes,
            expiresAt: expiry,
            obtainedAt: now.toISOString(),
          };
          this.account.set({
            platform: this.platform,
            displayName: tokenResp.accountName ?? 'LinkedIn account',
            externalUserId: tokenResp.accountId ?? 'linkedin',
            connectedAt: token.obtainedAt,
          });
          return token;
        }),
      );
  }

  connect$(): Observable<PlatformAccount> {
    return throwError(() => new Error('Use OAuthCoordinator.beginAuthorization for LINKEDIN'));
  }

  disconnect$(): Observable<void> {
    return defer(() => {
      this.account.set(null);
      return of(undefined);
    });
  }

  /**
   * LinkedIn publish is intentionally locked to the demo path.
   *
   * Asmir's instruction 2026-05-16: the connected company page is the live
   * Buzzer Fan page; no real test posts should land there. We keep OAuth
   * real so the connect UX is honest, but publish returns a synthetic
   * SUCCESS so the demo flow completes without touching the live feed.
   *
   * To enable real publishing, swap this stub for a /v2/ugcPosts call once
   * a separate sandbox Company Page (or member-level testing arrangement)
   * is set up.
   */
  publish$(post: PublishablePost): Observable<PublishResult> {
    return defer(() => {
      if (this.account() === null) {
        return of<PublishResult>({
          platform: this.platform,
          status: 'FAILED',
          postUrl: null,
          error: 'Not connected. Connect LinkedIn before publishing.',
        });
      }
      const postId = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      void post;
      return of<PublishResult>({
        platform: this.platform,
        status: 'SUCCESS',
        postUrl: `https://www.linkedin.com/feed/update/urn:li:share:${postId}`,
        error: null,
      }).pipe(delay(500));
    });
  }

  hydrateFromToken(token: OAuthToken): void {
    // The member name is resolved server-side at connect time (LinkedIn's
    // userinfo API is not browser-callable), and it is not stored on the token,
    // so on restore we surface a generic label rather than a blocked request.
    this.account.set({
      platform: this.platform,
      displayName: 'LinkedIn account',
      externalUserId: 'linkedin',
      connectedAt: token.obtainedAt,
    });
  }
}
