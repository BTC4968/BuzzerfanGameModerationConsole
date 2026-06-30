import { SocialPlatform } from './publishing.model';

export type PlatformMode = 'REAL' | 'DEMO' | 'PENDING' | 'SHARE';

const MODE_BY_PLATFORM: Record<SocialPlatform, PlatformMode> = {
  FACEBOOK: 'REAL',
  INSTAGRAM: 'REAL',
  LINKEDIN: 'REAL',
  REDDIT: 'DEMO',
  X: 'DEMO',
  WHATSAPP: 'SHARE',
};

export function platformMode(platform: SocialPlatform): PlatformMode {
  return MODE_BY_PLATFORM[platform];
}

export const PLATFORM_LABEL: Record<SocialPlatform, string> = {
  FACEBOOK: 'Facebook Page',
  INSTAGRAM: 'Instagram Business',
  LINKEDIN: 'LinkedIn',
  REDDIT: 'Reddit',
  WHATSAPP: 'WhatsApp',
  X: 'X (Twitter)',
};

export const PLATFORM_ICON: Record<SocialPlatform, string> = {
  FACEBOOK: 'facebook',
  INSTAGRAM: 'photo_camera',
  LINKEDIN: 'work',
  REDDIT: 'reddit',
  WHATSAPP: 'chat',
  X: 'close',
};
