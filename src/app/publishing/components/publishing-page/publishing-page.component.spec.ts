import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PublishingPageComponent } from './publishing-page.component';
import { ProviderRegistry } from '../../providers/provider-registry';
import { PublishingService } from '../../services/publishing.service';
import { OAuthCoordinator } from '../../auth/oauth-coordinator.service';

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

class MockOAuthCoordinator {
  async disconnect() {
    return Promise.resolve();
  }

  async restoreConnections() {
    return Promise.resolve();
  }
}

describe('PublishingPageComponent integration', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'publishing', component: PublishingPageComponent }
        ]),
        { provide: ProviderRegistry, useClass: MockProviderRegistry },
        { provide: OAuthCoordinator, useClass: MockOAuthCoordinator },
        PublishingService
      ]
    });

    harness = await RouterTestingHarness.create();
  });

  it('renders page header, status strip, and composer, and handles connections modal flows', async () => {
    // 1. Load the page
    await harness.navigateByUrl('/publishing', PublishingPageComponent);
    const element = harness.routeNativeElement as HTMLElement;

    // Verify header, status strip, and composer are rendered
    expect(element.querySelector('.page-header__title')?.textContent).toContain('Publish a post');
    expect(element.querySelector('app-connection-status-strip')).not.toBeNull();
    expect(element.querySelector('app-publish-composer')).not.toBeNull();

    // Verify modal is initially closed
    expect(element.querySelector('.modal-backdrop')).toBeNull();

    // 2. Open the "Manage connections" modal
    const manageBtn = element.querySelector('.strip__btn') as HTMLButtonElement;
    expect(manageBtn).not.toBeNull();
    manageBtn.click();
    harness.detectChanges();

    // Verify modal is open
    const backdrop = element.querySelector('.modal-backdrop') as HTMLElement;
    expect(backdrop).not.toBeNull();
    expect(element.querySelector('.modal')).not.toBeNull();

    // Verify all 6 platforms are displayed in the modal
    const platformNames = Array.from(element.querySelectorAll('.accounts__name')).map(el => el.textContent?.trim());
    expect(platformNames.length).toBe(6);
    expect(platformNames).toContain('Facebook Page');
    expect(platformNames).toContain('Instagram Business');
    expect(platformNames).toContain('LinkedIn');
    expect(platformNames).toContain('Reddit');
    expect(platformNames).toContain('WhatsApp');
    expect(platformNames).toContain('X (Twitter)');

    // 3. Close modal on backdrop click
    backdrop.click();
    harness.detectChanges();

    // Verify modal is closed
    expect(element.querySelector('.modal-backdrop')).toBeNull();

    // Open it again to test Escape key
    manageBtn.click();
    harness.detectChanges();
    expect(element.querySelector('.modal-backdrop')).not.toBeNull();

    // 4. Close modal on Escape key press
    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    document.dispatchEvent(escapeEvent);
    harness.detectChanges();

    // Verify modal is closed
    expect(element.querySelector('.modal-backdrop')).toBeNull();
  });
});
