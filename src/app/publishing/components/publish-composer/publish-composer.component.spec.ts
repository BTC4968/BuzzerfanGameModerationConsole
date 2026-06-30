import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of } from 'rxjs';

import { PublishComposerComponent } from './publish-composer.component';
import { ProviderRegistry } from '../../providers/provider-registry';
import { PublishingService } from '../../services/publishing.service';
import { PublishingPageComponent } from '../publishing-page/publishing-page.component';
import {
  PlatformAccount,
  PublishResult,
  PublishablePost,
  SocialPlatform,
} from '../../models/publishing.model';
import { SocialProvider } from '../../providers/social-provider.interface';
import { FacebookProvider } from '../../providers/facebook.provider';
import { InstagramProvider } from '../../providers/instagram.provider';
import { LinkedinProvider } from '../../providers/linkedin.provider';
import { RedditProvider } from '../../providers/reddit.provider';
import { WhatsAppProvider } from '../../providers/whatsapp.provider';
import { XProvider } from '../../providers/x.provider';

class MockProviderRegistry {
  get() {
    return {
      isConnected: () => false,
      getAccount: () => null,
    };
  }
  all() {
    return [];
  }
}

describe('PublishComposerComponent', () => {
  let component: PublishComposerComponent;
  let fixture: ComponentFixture<PublishComposerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublishComposerComponent],
      providers: [
        PublishingService,
        { provide: ProviderRegistry, useClass: MockProviderRegistry }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PublishComposerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('prefills the composer from draft data', async () => {
    const draft = {
      imageBlob: new Blob(['dummy-image'], { type: 'image/png' }),
      caption: 'Championship Final\nChelsea vs Arsenal\n24.05.2024 20:00\nAdd descriptive footer text...',
      hashtags: ['football', 'matchday', 'buzzer'],
      altText: 'Championship Final'
    };

    component.prefillFromDraft(draft);
    await fixture.whenStable();
    fixture.detectChanges();

    // 1. Verify public signals (compile-time checked)
    expect(component.caption()).toBe(draft.caption);
    expect(component.hashtags()).toBe('football, matchday, buzzer');
    expect(component.altText()).toBe(draft.altText);
    expect(component.imageFile()).not.toBeNull();
    expect(component.imageFile()?.name).toContain('arena-set-');

    // 2. Verify state propagation to DOM elements
    const element = fixture.nativeElement as HTMLElement;
    const textarea = element.querySelector('.composer__textarea') as HTMLTextAreaElement;
    expect(textarea.value).toBe(draft.caption);

    const inputs = Array.from(element.querySelectorAll('.composer__input')) as HTMLInputElement[];
    expect(inputs.length).toBe(2);
    expect(inputs[0].value).toBe('football, matchday, buzzer');
    expect(inputs[1].value).toBe(draft.altText);
  });
});

function makeStub(
  platform: SocialPlatform,
  opts: { connected?: boolean; publishResult?: PublishResult } = {},
): SocialProvider {
  const connected = opts.connected ?? false;
  const account: PlatformAccount = {
    platform,
    displayName: `${platform} Test`,
    externalUserId: `${platform}-test`,
    connectedAt: '2026-05-25T00:00:00Z',
  };
  return {
    platform,
    isConnected: () => connected,
    getAccount: () => (connected ? account : null),
    connect$: (): Observable<PlatformAccount> => of(account),
    disconnect$: (): Observable<void> => of(undefined),
    publish$: (post: PublishablePost): Observable<PublishResult> => {
      void post;
      if (opts.publishResult) return of(opts.publishResult);
      return of({
        platform,
        status: 'SUCCESS',
        postUrl: `https://example.test/${platform.toLowerCase()}/1`,
        error: null,
      });
    },
  };
}

describe('PublishComposer integration', () => {
  let harness: RouterTestingHarness;

  function setup(stubs: Record<SocialPlatform, ReturnType<typeof makeStub>>) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'publishing', component: PublishingPageComponent },
        ]),
        { provide: FacebookProvider, useValue: stubs.FACEBOOK },
        { provide: InstagramProvider, useValue: stubs.INSTAGRAM },
        { provide: LinkedinProvider, useValue: stubs.LINKEDIN },
        { provide: RedditProvider, useValue: stubs.REDDIT },
        { provide: WhatsAppProvider, useValue: stubs.WHATSAPP },
        { provide: XProvider, useValue: stubs.X },
      ],
    });
  }

  function defaultStubs(
    overrides: Partial<Record<SocialPlatform, ReturnType<typeof makeStub>>> = {},
  ): Record<SocialPlatform, ReturnType<typeof makeStub>> {
    return {
      FACEBOOK: makeStub('FACEBOOK'),
      INSTAGRAM: makeStub('INSTAGRAM'),
      LINKEDIN: makeStub('LINKEDIN'),
      REDDIT: makeStub('REDDIT'),
      WHATSAPP: makeStub('WHATSAPP'),
      X: makeStub('X'),
      ...overrides,
    };
  }

  async function openPage(): Promise<HTMLElement> {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/publishing', PublishingPageComponent);
    return harness.routeNativeElement as HTMLElement;
  }

  afterEach(() => TestBed.resetTestingModule());

  it('renders the page header and composer form', async () => {
    setup(defaultStubs());
    const page = await openPage();

    expect(page.querySelector('.page-header__title')?.textContent).toContain(
      'Publish a post',
    );
    expect(page.querySelector('app-publish-composer')).not.toBeNull();
    expect(page.querySelector('app-connection-status-strip')).not.toBeNull();
  });

  it('shows WhatsApp in the platform checklist', async () => {
    setup(defaultStubs());
    const page = await openPage();

    const targets = Array.from(
      page.querySelectorAll<HTMLElement>('.composer__target-name'),
    );
    const labels = targets.map((el) => el.textContent?.trim());

    expect(labels).toContain('WhatsApp');
    expect(labels).not.toContain('TikTok');
  });

  it('does not show TikTok in the platform checklist', async () => {
    setup(defaultStubs());
    const page = await openPage();

    const allText = page.textContent ?? '';

    expect(allText).not.toContain('TikTok');
  });

  it('marks disconnected platforms as not selectable', async () => {
    setup(defaultStubs());
    const page = await openPage();

    const whatsappTarget = Array.from(
      page.querySelectorAll<HTMLElement>('.composer__target'),
    ).find((el) => el.textContent?.includes('WhatsApp'));
    expect(whatsappTarget).toBeDefined();

    const checkbox = whatsappTarget!.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(checkbox?.disabled).toBe(true);
  });

  it('allows selecting a connected WhatsApp platform', async () => {
    setup(
      defaultStubs({
        WHATSAPP: makeStub('WHATSAPP', { connected: true }),
      }),
    );
    const page = await openPage();

    const whatsappTarget = Array.from(
      page.querySelectorAll<HTMLElement>('.composer__target'),
    ).find((el) => el.textContent?.includes('WhatsApp'));

    const checkbox = whatsappTarget!.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(checkbox?.disabled).toBe(false);

    checkbox!.click();
    harness.detectChanges();

    expect(checkbox!.checked).toBe(true);
  });

  it('publish button is disabled when no image or platform is selected', async () => {
    setup(
      defaultStubs({
        FACEBOOK: makeStub('FACEBOOK', { connected: true }),
      }),
    );
    const page = await openPage();

    const publishBtn = page.querySelector<HTMLButtonElement>(
      '.composer__publish',
    );
    expect(publishBtn?.disabled).toBe(true);
  });

  it('shows results after publishing to connected platforms', async () => {
    setup(
      defaultStubs({
        FACEBOOK: makeStub('FACEBOOK', { connected: true }),
        WHATSAPP: makeStub('WHATSAPP', { connected: true }),
      }),
    );
    const page = await openPage();

    const filePicker = page.querySelector('app-file-picker');
    expect(filePicker).not.toBeNull();

    const fileInput = filePicker!.querySelector<HTMLInputElement>(
      'input[type="file"]',
    );
    expect(fileInput).not.toBeNull();

    const testFile = new File(['test-image'], 'test.png', {
      type: 'image/png',
    });
    Object.defineProperty(fileInput!, 'files', { value: [testFile], writable: false });
    fileInput!.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();

    const facebookCheckbox = Array.from(
      page.querySelectorAll<HTMLElement>('.composer__target'),
    )
      .find((el) => el.textContent?.includes('Facebook'))
      ?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    facebookCheckbox!.click();
    harness.detectChanges();

    const whatsappCheckbox = Array.from(
      page.querySelectorAll<HTMLElement>('.composer__target'),
    )
      .find((el) => el.textContent?.includes('WhatsApp'))
      ?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    whatsappCheckbox!.click();
    harness.detectChanges();

    const publishBtn = page.querySelector<HTMLButtonElement>(
      '.composer__publish',
    );
    expect(publishBtn?.disabled).toBe(false);

    publishBtn!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const results = page.querySelectorAll('.composer__result');
    expect(results.length).toBe(2);

    const resultPlatforms = Array.from(results).map(
      (el) =>
        el.querySelector('.composer__result-platform')?.textContent?.trim(),
    );
    expect(resultPlatforms).toContain('Facebook Page');
    expect(resultPlatforms).toContain('WhatsApp');
  });

  it('shows failure result when a provider errors', async () => {
    setup(
      defaultStubs({
        FACEBOOK: makeStub('FACEBOOK', {
          connected: true,
          publishResult: {
            platform: 'FACEBOOK',
            status: 'FAILED',
            postUrl: null,
            error: 'No Facebook Pages found',
          },
        }),
      }),
    );
    const page = await openPage();

    const fileInput = page
      .querySelector('app-file-picker')!
      .querySelector<HTMLInputElement>('input[type="file"]')!;
    const testFile = new File(['img'], 'test.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [testFile], writable: false });
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();

    const facebookCheckbox = Array.from(
      page.querySelectorAll<HTMLElement>('.composer__target'),
    )
      .find((el) => el.textContent?.includes('Facebook'))
      ?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    facebookCheckbox!.click();
    harness.detectChanges();

    page.querySelector<HTMLButtonElement>('.composer__publish')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const failResult = page.querySelector('.composer__result--fail');
    expect(failResult).not.toBeNull();
    expect(failResult!.textContent).toContain('FAILED');
    expect(failResult!.textContent).toContain('No Facebook Pages found');
  });

  it('connection status strip shows correct platform count', async () => {
    setup(
      defaultStubs({
        FACEBOOK: makeStub('FACEBOOK', { connected: true }),
        WHATSAPP: makeStub('WHATSAPP', { connected: true }),
      }),
    );
    const page = await openPage();

    const strip = page.querySelector('app-connection-status-strip');
    expect(strip).not.toBeNull();
    expect(strip!.textContent).toContain('2');
  });
});
