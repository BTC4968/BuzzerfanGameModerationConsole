import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, of } from 'rxjs';

import {
  PublishResult,
  PublishablePost,
  SocialPlatform,
} from '../models/publishing.model';
import { ProviderRegistry } from '../providers/provider-registry';

/**
 * Coordinates fan-out publishing across selected social providers.
 *
 * The UI hands over the rendered image + caption metadata + chosen platforms;
 * this service drives each provider in parallel and reports per-platform
 * results without short-circuiting on a single failure. Provider transport
 * details (OAuth, REST endpoints) live in the providers under ../providers/*.
 */
@Injectable({ providedIn: 'root' })
export class PublishingService {
  private readonly registry = inject(ProviderRegistry);

  publishToPlatforms$(
    post: PublishablePost,
    platforms: readonly SocialPlatform[],
  ): Observable<PublishResult[]> {
    if (platforms.length === 0) {
      return of([]);
    }

    const calls = platforms.map((platform) =>
      this.registry
        .get(platform)
        .publish$(post)
        .pipe(
          catchError((err: unknown): Observable<PublishResult> =>
            of({
              platform,
              status: 'FAILED',
              postUrl: null,
              error: err instanceof Error ? err.message : 'Unknown error',
            }),
          ),
        ),
    );

    return forkJoin(calls);
  }

  listConnectedPlatforms(): SocialPlatform[] {
    return this.registry
      .all()
      .filter((provider) => provider.isConnected())
      .map((provider) => provider.platform);
  }
}
