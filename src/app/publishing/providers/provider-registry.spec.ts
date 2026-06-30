import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import {
  PlatformAccount,
  PublishResult,
  SOCIAL_PLATFORMS,
  SocialPlatform,
} from '../models/publishing.model';
import { FacebookProvider } from './facebook.provider';
import { InstagramProvider } from './instagram.provider';
import { LinkedinProvider } from './linkedin.provider';
import { ProviderRegistry } from './provider-registry';
import { RedditProvider } from './reddit.provider';
import { SocialProvider } from './social-provider.interface';
import { WhatsAppProvider } from './whatsapp.provider';
import { XProvider } from './x.provider';

function makeStub(platform: SocialPlatform): SocialProvider {
  const account: PlatformAccount = {
    platform,
    displayName: `${platform} Stub`,
    externalUserId: `${platform}-stub`,
    connectedAt: '2026-05-17T00:00:00Z',
  };
  return {
    platform,
    isConnected: () => false,
    getAccount: () => null,
    connect$: (): Observable<PlatformAccount> => of(account),
    disconnect$: (): Observable<void> => of(undefined),
    publish$: (): Observable<PublishResult> =>
      of({ platform, status: 'SUCCESS', postUrl: null, error: null }),
  };
}

describe('ProviderRegistry', () => {
  let registry: ProviderRegistry;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProviderRegistry,
        { provide: FacebookProvider, useValue: makeStub('FACEBOOK') },
        { provide: InstagramProvider, useValue: makeStub('INSTAGRAM') },
        { provide: LinkedinProvider, useValue: makeStub('LINKEDIN') },
        { provide: RedditProvider, useValue: makeStub('REDDIT') },
        { provide: WhatsAppProvider, useValue: makeStub('WHATSAPP') },
        { provide: XProvider, useValue: makeStub('X') },
      ],
    });
    registry = TestBed.inject(ProviderRegistry);
  });

  it('returns the correct provider for each platform', () => {
    for (const platform of SOCIAL_PLATFORMS) {
      expect(registry.get(platform).platform).toBe(platform);
    }
  });

  it('all() returns one provider per declared platform', () => {
    const all = registry.all();

    expect(all.length).toBe(SOCIAL_PLATFORMS.length);
    const platforms = new Set(all.map((provider) => provider.platform));
    for (const platform of SOCIAL_PLATFORMS) {
      expect(platforms.has(platform)).toBe(true);
    }
  });
});
