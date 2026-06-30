import { Component, ViewChild } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { of } from 'rxjs';

import { ConnectedAccountsComponent } from './connected-accounts.component';
import { ConnectionStatusStripComponent } from '../connection-status-strip/connection-status-strip.component';
import { ProviderRegistry } from '../../providers/provider-registry';
import { OAuthCoordinator } from '../../auth/oauth-coordinator.service';
import { SocialPlatform, PlatformAccount } from '../../models/publishing.model';
import { SocialProvider } from '../../providers/social-provider.interface';

class MockOAuthCoordinator {
  constructor(private registry: ProviderRegistry) {}

  async beginAuthorization(platform: SocialPlatform): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const provider = this.registry.get(platform) as any;
    provider.isConnected = () => true;
    provider.getAccount = () => ({
      platform,
      displayName: `${platform} Account`,
      externalUserId: `${platform}-123`,
      connectedAt: new Date().toISOString(),
    });
    return Promise.resolve();
  }

  async connectDirectly(platform: SocialPlatform): Promise<void> {
    return this.beginAuthorization(platform);
  }

  async disconnect(platform: SocialPlatform): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const provider = this.registry.get(platform) as any;
    provider.isConnected = () => false;
    provider.getAccount = () => null;
    return Promise.resolve();
  }

  async restoreConnections(): Promise<void> {
    return Promise.resolve();
  }
}

class MockProviderRegistry {
  private readonly providers = new Map<SocialPlatform, SocialProvider>();

  constructor() {
    for (const platform of ['FACEBOOK', 'INSTAGRAM', 'LINKEDIN', 'REDDIT', 'WHATSAPP', 'X'] as SocialPlatform[]) {
      this.providers.set(platform, this.createMockProvider(platform));
    }
  }

  get(platform: SocialPlatform): SocialProvider {
    return this.providers.get(platform)!;
  }

  all(): SocialProvider[] {
    return Array.from(this.providers.values());
  }

  private createMockProvider(platform: SocialPlatform): SocialProvider {
    let isConnected = false;
    let account: PlatformAccount | null = null;
    
    const baseProvider: SocialProvider = {
      platform,
      isConnected: () => isConnected,
      getAccount: () => account,
      connect$: () => {
        isConnected = true;
        account = {
          platform,
          displayName: `${platform} Account`,
          externalUserId: `${platform}-123`,
          connectedAt: new Date().toISOString(),
        };
        return of(account);
      },
      disconnect$: () => {
        isConnected = false;
        account = null;
        return of(undefined);
      },
      publish$: () => of({
        platform,
        status: 'SUCCESS',
        postUrl: null,
        error: null,
      }),
    };

    if (['FACEBOOK', 'INSTAGRAM', 'LINKEDIN'].includes(platform)) {
      return {
        ...baseProvider,
        oauthConfig: () => ({
          clientId: 'client-id',
          authUrl: 'https://example.test/auth',
          tokenUrl: 'https://example.test/token',
          scopes: [],
        }),
        exchangeCode$: () => of({
          accessToken: 'token',
          expiresIn: 3600,
        }),
      } as unknown as SocialProvider;
    }

    return baseProvider;
  }
}

@Component({
  standalone: true,
  imports: [ConnectedAccountsComponent, ConnectionStatusStripComponent],
  template: `
    <app-connection-status-strip />
    <app-connected-accounts (changed)="onChanged()" />
  `
})
class TestHostComponent {
  @ViewChild(ConnectionStatusStripComponent) strip!: ConnectionStatusStripComponent;

  onChanged() {
    this.strip.refresh();
  }
}

describe('ConnectedAccountsComponent connection integration', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        { provide: ProviderRegistry, useClass: MockProviderRegistry },
        {
          provide: OAuthCoordinator,
          useFactory: (reg: ProviderRegistry) => new MockOAuthCoordinator(reg),
          deps: [ProviderRegistry]
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('performs connection and disconnection flow for Facebook and updates status strip count', async () => {
    fixture.detectChanges();
    const statusText = fixture.nativeElement.querySelector('.strip__count')?.textContent;
    expect(statusText).toContain('0 / 6 live channels connected');

    const accounts = Array.from(fixture.nativeElement.querySelectorAll('.accounts__item')) as HTMLElement[];
    const facebookRow = accounts.find(acc => acc.querySelector('.accounts__name')?.textContent?.includes('Facebook Page'));
    expect(facebookRow).toBeDefined();
    
    expect(facebookRow!.querySelector('.accounts__status')?.textContent).toContain('Not connected');

    const connectBtn = facebookRow!.querySelector('button.accounts__btn:not(.accounts__btn--icon)') as HTMLButtonElement;
    expect(connectBtn.textContent).toContain('Connect');
    
    connectBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(facebookRow!.querySelector('.accounts__status')?.textContent).toContain('Connected');

    const statusTextAfterConnect = fixture.nativeElement.querySelector('.strip__count')?.textContent;
    expect(statusTextAfterConnect).toContain('1 / 6 live channels connected');

    const disconnectBtn = facebookRow!.querySelector('button.accounts__btn:not(.accounts__btn--icon)') as HTMLButtonElement;
    expect(disconnectBtn.textContent).toContain('Disconnect');

    disconnectBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(facebookRow!.querySelector('.accounts__status')?.textContent).toContain('Not connected');

    const statusTextAfterDisconnect = fixture.nativeElement.querySelector('.strip__count')?.textContent;
    expect(statusTextAfterDisconnect).toContain('0 / 6 live channels connected');
  });
});
