import { Injectable, inject } from '@angular/core';

import { SocialPlatform } from '../models/publishing.model';
import { FacebookProvider } from './facebook.provider';
import { InstagramProvider } from './instagram.provider';
import { LinkedinProvider } from './linkedin.provider';
import { RedditProvider } from './reddit.provider';
import { SocialProvider } from './social-provider.interface';
import { WhatsAppProvider } from './whatsapp.provider';
import { XProvider } from './x.provider';

@Injectable({ providedIn: 'root' })
export class ProviderRegistry {
  private readonly facebook = inject(FacebookProvider);
  private readonly instagram = inject(InstagramProvider);
  private readonly linkedin = inject(LinkedinProvider);
  private readonly reddit = inject(RedditProvider);
  private readonly whatsapp = inject(WhatsAppProvider);
  private readonly x = inject(XProvider);

  private readonly byPlatform: Record<SocialPlatform, SocialProvider> = {
    FACEBOOK: this.facebook,
    INSTAGRAM: this.instagram,
    LINKEDIN: this.linkedin,
    REDDIT: this.reddit,
    WHATSAPP: this.whatsapp,
    X: this.x,
  };

  get(platform: SocialPlatform): SocialProvider {
    return this.byPlatform[platform];
  }

  all(): SocialProvider[] {
    return Object.values(this.byPlatform);
  }
}
