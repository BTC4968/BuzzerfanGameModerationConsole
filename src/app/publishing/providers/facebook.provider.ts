import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, defer, from, of, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { OAUTH_PUBLIC_CONFIG } from '../../../environments/oauth-public-config';
import { PUBLISHING_API_BASE_URL } from '../config/api.config';
import { EncryptedTokenStorage } from '../auth/encrypted-token-storage.service';
import { META_SCOPES } from '../auth/meta-scopes';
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
}

interface FacebookMeResponse {
  id: string;
  name: string;
}

interface FacebookPageEntry {
  access_token: string;
  id: string;
  name: string;
}

interface FacebookAccountsResponse {
  data: readonly FacebookPageEntry[];
}

interface FacebookPhotoResponse {
  id: string;
  post_id?: string;
}

interface FacebookErrorResponse {
  error?: {
    message?: string;
    type?: string;
    code?: number;
  };
}

const GRAPH_BASE = 'https://graph.facebook.com/v21.0';

/**
 * Facebook Graph API adapter.
 *
 * Scopes: pages_manage_posts, pages_read_engagement, public_profile.
 * Auth: Facebook Login redirect, server-side code-to-token exchange.
 * Image post: GET /me/accounts -> pick first managed Page -> POST
 * /{page-id}/photos with multipart source + caption using the page token.
 */
@Injectable({ providedIn: 'root' })
export class FacebookProvider implements OAuthCapableProvider {
  readonly platform = 'FACEBOOK' as const;
  private readonly http = inject(HttpClient);
  private readonly storage = inject(EncryptedTokenStorage);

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
      authorizationEndpoint: 'https://www.facebook.com/v21.0/dialog/oauth',
      tokenEndpoint: `${GRAPH_BASE}/oauth/access_token`,
      clientId: OAUTH_PUBLIC_CONFIG.facebook.appId,
      redirectUri: `${window.location.origin}/oauth/callback/facebook`,
      scopes: META_SCOPES,
      usePkce: false,
      extraAuthorizeParams: { display: 'popup' },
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
        switchMap((tokenResp) =>
          this.http
            .get<FacebookMeResponse>(
              `${GRAPH_BASE}/me?fields=id,name&access_token=${tokenResp.accessToken}`,
            )
            .pipe(map((me) => ({ tokenResp, me }))),
        ),
        map(({ tokenResp, me }) => {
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
            displayName: me.name,
            externalUserId: me.id,
            connectedAt: token.obtainedAt,
          });
          return token;
        }),
      );
  }

  connect$(): Observable<PlatformAccount> {
    return throwError(() => new Error('Use OAuthCoordinator.beginAuthorization for FACEBOOK'));
  }

  disconnect$(): Observable<void> {
    return defer(() => {
      this.account.set(null);
      return of(undefined);
    });
  }

  /**
   * Real publish to a Facebook Page.
   *
   * Flow:
   *   1. Load the stored user token (from EncryptedTokenStorage).
   *   2. GET /me/accounts to fetch the user's managed Pages.
   *   3. Pick the first Page (single-page demo path; multi-page selector is
   *      a follow-up). Use that Page's access_token, not the user token.
   *   4. POST multipart /{page-id}/photos with source = image blob,
   *      caption = post.caption + hashtags.
   *   5. Build the post URL from the response post_id.
   */
  publish$(post: PublishablePost): Observable<PublishResult> {
    if (this.account() === null) {
      return of<PublishResult>({
        platform: this.platform,
        status: 'FAILED',
        postUrl: null,
        error: 'Not connected. Connect Facebook before publishing.',
      });
    }

    return this.storage.load$(this.platform).pipe(
      switchMap((token) => {
        if (token === null) {
          return throwError(() => new Error('Stored Facebook token not found.'));
        }
        return this.http.get<FacebookAccountsResponse>(
          `${GRAPH_BASE}/me/accounts?fields=id,name,access_token&access_token=${token.accessToken}`,
        );
      }),
      switchMap((accounts) => {
        const page = accounts.data[0];
        if (page === undefined) {
          return throwError(
            () => new Error('No Facebook Pages found. Link a Page to your account first.'),
          );
        }
        return from(this.uploadPhoto(page, post)).pipe(
          map((response) => ({ page, response })),
        );
      }),
      map(({ page, response }) => {
        const postUrl = response.post_id
          ? `https://facebook.com/${response.post_id}`
          : `https://facebook.com/${page.id}/photos/${response.id}`;
        return {
          platform: this.platform,
          status: 'SUCCESS' as const,
          postUrl,
          error: null,
        };
      }),
      catchError((err) => this.toFailureResult$(err)),
    );
  }

  hydrateFromToken(token: OAuthToken): void {
    this.http
      .get<FacebookMeResponse>(
        `${GRAPH_BASE}/me?fields=id,name&access_token=${token.accessToken}`,
      )
      .subscribe({
        next: (me) => {
          this.account.set({
            platform: this.platform,
            displayName: me.name,
            externalUserId: me.id,
            connectedAt: token.obtainedAt,
          });
        },
        error: () => {
          this.account.set(null);
        },
      });
  }

  private async uploadPhoto(
    page: FacebookPageEntry,
    post: PublishablePost,
  ): Promise<FacebookPhotoResponse> {
    const form = new FormData();
    form.append('source', post.imageBlob);
    form.append('caption', this.buildCaption(post));
    form.append('access_token', page.access_token);

    const response = await fetch(`${GRAPH_BASE}/${page.id}/photos`, {
      method: 'POST',
      body: form,
    });
    const payload = (await response.json()) as FacebookPhotoResponse & FacebookErrorResponse;
    if (!response.ok || payload.error !== undefined) {
      throw new Error(payload.error?.message ?? `HTTP ${response.status} from Graph API.`);
    }
    return payload;
  }

  private buildCaption(post: PublishablePost): string {
    const tags = post.hashtags
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
    return tags.length > 0 ? `${post.caption}\n\n${tags}` : post.caption;
  }

  private toFailureResult$(err: unknown): Observable<PublishResult> {
    const error = err instanceof Error ? err.message : 'Unknown Facebook publish error';
    return of<PublishResult>({
      platform: this.platform,
      status: 'FAILED',
      postUrl: null,
      error,
    });
  }
}
