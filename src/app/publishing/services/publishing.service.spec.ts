import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import {
  PlatformAccount,
  PublishablePost,
  PublishResult,
  SocialPlatform,
} from '../models/publishing.model';
import { ProviderRegistry } from '../providers/provider-registry';
import { SocialProvider } from '../providers/social-provider.interface';
import { PublishingService } from './publishing.service';

interface FakeProviderOptions {
  connected?: boolean;
  publish?: () => Observable<PublishResult>;
}

function makeProvider(
  platform: SocialPlatform,
  opts: FakeProviderOptions = {},
): SocialProvider {
  const account: PlatformAccount = {
    platform,
    displayName: `${platform} Account`,
    externalUserId: `${platform}-1`,
    connectedAt: '2026-05-17T00:00:00Z',
  };
  const isConnected = opts.connected ?? true;
  return {
    platform,
    isConnected: () => isConnected,
    getAccount: () => (isConnected ? account : null),
    connect$: () => of(account),
    disconnect$: () => of(undefined),
    publish$:
      opts.publish ??
      ((): Observable<PublishResult> =>
        of({
          platform,
          status: 'SUCCESS',
          postUrl: `https://example.test/${platform.toLowerCase()}/1`,
          error: null,
        })),
  };
}

function makePost(): PublishablePost {
  return {
    imageBlob: new Blob(['test'], { type: 'image/png' }),
    caption: 'Test caption',
    hashtags: ['test'],
    altText: 'Test alt',
  };
}

class StubRegistry {
  constructor(private readonly providers: Map<SocialPlatform, SocialProvider>) {}

  get(platform: SocialPlatform): SocialProvider {
    const provider = this.providers.get(platform);
    if (provider === undefined) {
      throw new Error(`No provider registered for ${platform}`);
    }
    return provider;
  }

  all(): SocialProvider[] {
    return Array.from(this.providers.values());
  }
}

function configureWith(providers: SocialProvider[]): PublishingService {
  const map = new Map<SocialPlatform, SocialProvider>();
  for (const provider of providers) {
    map.set(provider.platform, provider);
  }
  TestBed.configureTestingModule({
    providers: [
      PublishingService,
      { provide: ProviderRegistry, useValue: new StubRegistry(map) },
    ],
  });
  return TestBed.inject(PublishingService);
}

describe('PublishingService', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('returns an empty array when no platforms are selected', async () => {
    const service = configureWith([makeProvider('FACEBOOK')]);

    const results = await service.publishToPlatforms$(makePost(), []).toPromise();

    expect(results).toEqual([]);
  });

  it('fans out across selected platforms in parallel', async () => {
    const service = configureWith([
      makeProvider('FACEBOOK'),
      makeProvider('INSTAGRAM'),
    ]);

    const results = await service
      .publishToPlatforms$(makePost(), ['FACEBOOK', 'INSTAGRAM'])
      .toPromise();

    expect(results?.length).toBe(2);
    expect(results?.every((result) => result.status === 'SUCCESS')).toBe(true);
    expect(results?.map((result) => result.platform).sort()).toEqual([
      'FACEBOOK',
      'INSTAGRAM',
    ]);
  });

  it('does not short-circuit when one provider fails', async () => {
    const service = configureWith([
      makeProvider('FACEBOOK'),
      makeProvider('INSTAGRAM', {
        publish: () => throwError(() => new Error('IG Business not linked')),
      }),
    ]);

    const results = await service
      .publishToPlatforms$(makePost(), ['FACEBOOK', 'INSTAGRAM'])
      .toPromise();

    const facebookResult = results?.find((result) => result.platform === 'FACEBOOK');
    const instagramResult = results?.find((result) => result.platform === 'INSTAGRAM');

    expect(facebookResult?.status).toBe('SUCCESS');
    expect(instagramResult?.status).toBe('FAILED');
    expect(instagramResult?.error).toBe('IG Business not linked');
    expect(instagramResult?.postUrl).toBeNull();
  });

  it('maps non-Error throws to "Unknown error"', async () => {
    const service = configureWith([
      makeProvider('FACEBOOK', { publish: () => throwError(() => 'oh no') }),
    ]);

    const results = await service
      .publishToPlatforms$(makePost(), ['FACEBOOK'])
      .toPromise();

    expect(results?.[0].status).toBe('FAILED');
    expect(results?.[0].error).toBe('Unknown error');
  });

  it('listConnectedPlatforms returns only providers reporting connected', () => {
    const service = configureWith([
      makeProvider('FACEBOOK', { connected: true }),
      makeProvider('INSTAGRAM', { connected: false }),
      makeProvider('LINKEDIN', { connected: true }),
    ]);

    const connected = service.listConnectedPlatforms().sort();

    expect(connected).toEqual(['FACEBOOK', 'LINKEDIN']);
  });
});
