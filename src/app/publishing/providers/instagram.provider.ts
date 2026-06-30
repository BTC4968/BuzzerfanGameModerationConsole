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
  instagram_business_account?: { id: string };
}

interface FacebookAccountsResponse {
  data: readonly FacebookPageEntry[];
}

interface FacebookUnpublishedPhotoResponse {
  id: string;
}

interface FacebookPhotoSourceResponse {
  source?: string;
  images?: readonly { source: string; width: number; height: number }[];
}

interface InstagramMediaCreationResponse {
  id: string;
}

interface InstagramPublishResponse {
  id: string;
}

interface InstagramMediaInfoResponse {
  permalink?: string;
}

interface GraphErrorResponse {
  error?: { message?: string; type?: string; code?: number };
}

const GRAPH_BASE = 'https://graph.facebook.com/v21.0';

/**
 * Instagram Graph API adapter (Business / Creator accounts only).
 *
 * Account must be linked to a Facebook Page with an Instagram Business
 * account attached. Shares the FB app credentials and the FB user token.
 *
 * Image-hosting note: Instagram's content-publish API only accepts an
 * `image_url`, not a binary upload. To stay inside Meta and avoid third-
 * party image hosts, we upload the image to the Page's media library
 * (`published=false`), read back its `source` URL, then hand that URL to
 * Instagram. Production should swap this for a proper image CDN.
 */
@Injectable({ providedIn: 'root' })
export class InstagramProvider implements OAuthCapableProvider {
  readonly platform = 'INSTAGRAM' as const;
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
      clientId: OAUTH_PUBLIC_CONFIG.instagram.appId,
      redirectUri: `${window.location.origin}/oauth/callback/instagram`,
      scopes: META_SCOPES,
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
            displayName: `${me.name} (Instagram)`,
            externalUserId: me.id,
            connectedAt: token.obtainedAt,
          });
          return token;
        }),
      );
  }

  connect$(): Observable<PlatformAccount> {
    return throwError(() => new Error('Use OAuthCoordinator.beginAuthorization for INSTAGRAM'));
  }

  disconnect$(): Observable<void> {
    return defer(() => {
      this.account.set(null);
      return of(undefined);
    });
  }

  /**
   * Real publish to an Instagram Business account via the Page.
   *
   * Flow:
   *   1. Load the user token.
   *   2. GET /me/accounts to fetch Pages + linked instagram_business_account.
   *   3. Find the first Page that has an attached IG Business account.
   *   4. Upload the image to that Page's media library (published=false)
   *      using the page access_token. Read back its image source URL.
   *   5. POST /{ig-user-id}/media with image_url + caption (creation_id).
   *   6. POST /{ig-user-id}/media_publish with that creation_id.
   *   7. Fetch the resulting media's permalink for the result URL.
   */
  publish$(post: PublishablePost): Observable<PublishResult> {
    if (this.account() === null) {
      return of<PublishResult>({
        platform: this.platform,
        status: 'FAILED',
        postUrl: null,
        error: 'Not connected. Connect Instagram before publishing.',
      });
    }

    return this.storage.load$(this.platform).pipe(
      switchMap((token) => {
        if (token === null) {
          return throwError(() => new Error('Stored Instagram token not found.'));
        }
        return this.http.get<FacebookAccountsResponse>(
          `${GRAPH_BASE}/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${token.accessToken}`,
        );
      }),
      switchMap((accounts) => {
        const page = accounts.data.find((p) => p.instagram_business_account !== undefined);
        if (page === undefined || page.instagram_business_account === undefined) {
          return throwError(
            () =>
              new Error(
                'No Instagram Business account found on any of your Pages. Link an IG Business account to a Facebook Page first.',
              ),
          );
        }
        return from(this.performPublish(page, post));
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
            displayName: `${me.name} (Instagram)`,
            externalUserId: me.id,
            connectedAt: token.obtainedAt,
          });
        },
        error: () => {
          this.account.set(null);
        },
      });
  }

  private async performPublish(
    page: FacebookPageEntry,
    post: PublishablePost,
  ): Promise<PublishResult> {
    const igUserId = page.instagram_business_account!.id;
    const caption = this.buildCaption(post);

    const imageUrl = await this.uploadToPageMediaLibrary(page, post);

    const creation = await this.callGraphPost<InstagramMediaCreationResponse>(
      `${GRAPH_BASE}/${igUserId}/media`,
      {
        image_url: imageUrl,
        caption,
        access_token: page.access_token,
      },
    );

    const published = await this.callGraphPost<InstagramPublishResponse>(
      `${GRAPH_BASE}/${igUserId}/media_publish`,
      {
        creation_id: creation.id,
        access_token: page.access_token,
      },
    );

    const permalink = await this.fetchMediaPermalink(published.id, page.access_token);

    return {
      platform: this.platform,
      status: 'SUCCESS',
      postUrl: permalink ?? `https://www.instagram.com/p/${published.id}`,
      error: null,
    };
  }

  private async uploadToPageMediaLibrary(
    page: FacebookPageEntry,
    post: PublishablePost,
  ): Promise<string> {
    const form = new FormData();
    form.append('source', post.imageBlob);
    form.append('published', 'false');
    form.append('access_token', page.access_token);

    const uploadResp = await fetch(`${GRAPH_BASE}/${page.id}/photos`, {
      method: 'POST',
      body: form,
    });
    const uploadPayload = (await uploadResp.json()) as FacebookUnpublishedPhotoResponse &
      GraphErrorResponse;
    if (!uploadResp.ok || uploadPayload.error !== undefined) {
      throw new Error(
        uploadPayload.error?.message ?? `Image upload to Page failed (HTTP ${uploadResp.status}).`,
      );
    }

    const sourceResp = await fetch(
      `${GRAPH_BASE}/${uploadPayload.id}?fields=source,images&access_token=${page.access_token}`,
    );
    const sourcePayload = (await sourceResp.json()) as FacebookPhotoSourceResponse &
      GraphErrorResponse;
    if (!sourceResp.ok || sourcePayload.error !== undefined) {
      throw new Error(
        sourcePayload.error?.message ??
          `Could not read photo source URL (HTTP ${sourceResp.status}).`,
      );
    }
    const url =
      sourcePayload.images?.[0]?.source ??
      sourcePayload.source ??
      null;
    if (url === null) {
      throw new Error('Photo uploaded to FB Page but no source URL returned.');
    }
    return url;
  }

  private async callGraphPost<T>(url: string, body: Record<string, string>): Promise<T> {
    const form = new FormData();
    for (const [key, value] of Object.entries(body)) {
      form.append(key, value);
    }
    const response = await fetch(url, { method: 'POST', body: form });
    const payload = (await response.json()) as T & GraphErrorResponse;
    if (!response.ok || payload.error !== undefined) {
      throw new Error(payload.error?.message ?? `Graph POST failed (HTTP ${response.status}).`);
    }
    return payload;
  }

  private async fetchMediaPermalink(
    mediaId: string,
    pageToken: string,
  ): Promise<string | null> {
    try {
      const response = await fetch(
        `${GRAPH_BASE}/${mediaId}?fields=permalink&access_token=${pageToken}`,
      );
      if (!response.ok) {
        return null;
      }
      const payload = (await response.json()) as InstagramMediaInfoResponse;
      return payload.permalink ?? null;
    } catch {
      return null;
    }
  }

  private buildCaption(post: PublishablePost): string {
    const tags = post.hashtags
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
    return tags.length > 0 ? `${post.caption}\n\n${tags}` : post.caption;
  }

  private toFailureResult$(err: unknown): Observable<PublishResult> {
    const error = err instanceof Error ? err.message : 'Unknown Instagram publish error';
    return of<PublishResult>({
      platform: this.platform,
      status: 'FAILED',
      postUrl: null,
      error,
    });
  }
}
