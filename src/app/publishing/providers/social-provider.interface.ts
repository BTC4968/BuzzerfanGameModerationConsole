import { Observable } from 'rxjs';

import {
  PlatformAccount,
  PublishResult,
  PublishablePost,
  SocialPlatform,
} from '../models/publishing.model';

/**
 * Per-platform adapter contract. Each social provider implements this so the
 * PublishingService can drive Facebook, Instagram, WhatsApp and X through the
 * same surface. Observable APIs follow DEVELOPER_GUIDE §5 ($-suffixed methods).
 */
export interface SocialProvider {
  readonly platform: SocialPlatform;

  isConnected(): boolean;
  getAccount(): PlatformAccount | null;

  connect$(): Observable<PlatformAccount>;
  disconnect$(): Observable<void>;

  publish$(post: PublishablePost): Observable<PublishResult>;
}
