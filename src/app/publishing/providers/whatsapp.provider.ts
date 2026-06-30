import { Injectable, signal } from '@angular/core';
import { Observable, defer, of } from 'rxjs';

import {
  PlatformAccount,
  PublishResult,
  PublishablePost,
} from '../models/publishing.model';
import { SocialProvider } from './social-provider.interface';

@Injectable({ providedIn: 'root' })
export class WhatsAppProvider implements SocialProvider {
  readonly platform = 'WHATSAPP' as const;

  private readonly account = signal<PlatformAccount | null>(null);

  isConnected(): boolean {
    return this.account() !== null;
  }

  getAccount(): PlatformAccount | null {
    return this.account();
  }

  connect$(): Observable<PlatformAccount> {
    return defer(() => {
      const account: PlatformAccount = {
        platform: this.platform,
        displayName: 'WhatsApp Share',
        externalUserId: 'whatsapp-share',
        connectedAt: new Date().toISOString(),
      };
      this.account.set(account);
      return of(account);
    });
  }

  disconnect$(): Observable<void> {
    return defer(() => {
      this.account.set(null);
      return of(undefined);
    });
  }

  publish$(post: PublishablePost): Observable<PublishResult> {
    return defer(() => {
      const tags = post.hashtags
        .map((t) => (t.startsWith('#') ? t : `#${t}`))
        .join(' ');
      const text = tags.length > 0 ? `${post.caption}\n\n${tags}` : post.caption;
      const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

      window.open(shareUrl, '_blank', 'noopener,noreferrer');

      return of<PublishResult>({
        platform: this.platform,
        status: 'SUCCESS',
        postUrl: shareUrl,
        error: null,
      });
    });
  }
}
