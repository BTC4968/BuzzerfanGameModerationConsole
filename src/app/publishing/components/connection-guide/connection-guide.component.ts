import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { SocialPlatform } from '../../models/publishing.model';
import { PLATFORM_LABEL, PlatformMode, platformMode } from '../../models/platform-mode';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface GuideStep {
  readonly title: string;
  readonly body: string;
  readonly link?: { readonly label: string; readonly href: string };
}

interface GuideContent {
  readonly intro: string;
  readonly requirements: readonly string[];
  readonly steps: readonly GuideStep[];
  readonly note?: string;
}

const GUIDES: Record<SocialPlatform, GuideContent> = {
  FACEBOOK: {
    intro:
      'Facebook only allows posting through a Page you administer — personal timelines are not supported by the Graph API.',
    requirements: [
      'A Facebook account that is an admin of at least one Facebook Page.',
      'If you only have a personal profile, create a Page first.',
    ],
    steps: [
      {
        title: 'Create or confirm a Facebook Page',
        body: 'Open Pages and either pick an existing Page you admin or create a new one.',
        link: { label: 'Open facebook.com/pages/create', href: 'https://www.facebook.com/pages/create' },
      },
      {
        title: 'Click Connect on the Facebook Page row',
        body: 'Sign in with the Facebook account that admins the Page and grant the requested permissions (pages_manage_posts, pages_read_engagement).',
      },
      {
        title: 'You are done',
        body: 'After authorisation you will land back here with Facebook marked Connected. Instagram will also flip to Connected if a Business account is linked to your Page.',
      },
    ],
    note: 'If you see "App not active" you have not been added as a tester yet — accept the invite at developers.facebook.com/requests/ first.',
  },
  INSTAGRAM: {
    intro: 'Instagram publishing goes through a linked Facebook Page. Instagram Business is required.',
    requirements: [
      'Instagram account converted to Business or Creator.',
      'That Instagram account linked to a Facebook Page you admin.',
    ],
    steps: [
      {
        title: 'Convert your Instagram to Business',
        body: 'In the Instagram app: Settings → Account → Switch to Professional Account → Business.',
      },
      {
        title: 'Link Instagram to a Facebook Page',
        body: 'In Facebook Page settings → Linked Accounts → Instagram, sign into the Instagram Business account.',
      },
      {
        title: 'Connect on this page',
        body: 'Connecting Facebook above also connects Instagram in the same auth round. If only Facebook turned green, re-run Connect after linking the IG account.',
      },
    ],
  },
  LINKEDIN: {
    intro:
      'LinkedIn connects via OpenID Connect. Publishing is intentionally stubbed for now — the Connect flow proves auth works without posting to the live Buzzer Fan Company page.',
    requirements: ['Any LinkedIn member account.'],
    steps: [
      {
        title: 'Click Connect on the LinkedIn row',
        body: 'You will be redirected to LinkedIn, asked to grant openid + profile + email + w_member_social, and bounced back here.',
      },
      {
        title: 'Connected',
        body: 'Your display name and connect timestamp appear on the card. Publish flows return a synthesised SUCCESS but never post to LinkedIn.',
      },
    ],
    note: 'Real LinkedIn publishing is gated until we have a non-production test Company Page.',
  },
  REDDIT: {
    intro:
      'Reddit currently runs on the demo path — anti-abuse protections are blocking our dev OAuth, so we ship a deterministic mock so the workflow stays exercisable.',
    requirements: ['No setup needed for demo mode.'],
    steps: [
      {
        title: 'Click Connect to simulate',
        body: 'A mock account is attached locally with a fake handle. Publishing returns a synthesised SUCCESS with a placeholder URL.',
      },
    ],
    note: 'Real Reddit OAuth will be re-enabled once the anti-abuse block clears.',
  },
  X: {
    intro: 'X (Twitter) runs on the demo path while we wait on platform access.',
    requirements: ['No setup needed for demo mode.'],
    steps: [
      {
        title: 'Click Connect to simulate',
        body: 'A mock X account is attached locally. Publish returns a synthesised SUCCESS.',
      },
    ],
  },
  WHATSAPP: {
    intro: 'WhatsApp sharing opens a pre-filled message in WhatsApp Web or the native app. No OAuth or app review is needed.',
    requirements: ['A WhatsApp account on your phone.'],
    steps: [
      {
        title: 'Click Connect on the WhatsApp row',
        body: 'This enables the WhatsApp option in the Publish rail. No external sign-in is required.',
      },
      {
        title: 'Publish a post',
        body: 'When you publish, a new tab opens with your caption and hashtags pre-filled in a WhatsApp message. Pick a contact or group and send.',
      },
    ],
    note: 'WhatsApp does not support image upload via share links. The caption text is shared; attach the image manually in the WhatsApp chat if needed.',
  },
};

@Component({
  selector: 'app-connection-guide',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connection-guide.component.html',
  styleUrl: './connection-guide.component.scss',
})
export class ConnectionGuideComponent {
  readonly platform = input.required<SocialPlatform>();
  readonly closed = output<void>();

  protected readonly label = computed(() => PLATFORM_LABEL[this.platform()]);
  protected readonly mode = computed<PlatformMode>(() => platformMode(this.platform()));
  protected readonly content = computed<GuideContent>(() => GUIDES[this.platform()]);

  protected onClose(): void {
    this.closed.emit();
  }
}
