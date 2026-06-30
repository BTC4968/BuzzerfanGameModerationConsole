export type SocialPlatform =
  | 'FACEBOOK'
  | 'INSTAGRAM'
  | 'LINKEDIN'
  | 'REDDIT'
  | 'WHATSAPP'
  | 'X';

export type PublishStatus = 'IDLE' | 'PENDING' | 'SUCCESS' | 'FAILED';

export interface PlatformAccount {
  platform: SocialPlatform;
  displayName: string;
  externalUserId: string;
  connectedAt: string;
}

export interface PublishablePost {
  imageBlob: Blob;
  caption: string;
  hashtags: readonly string[];
  altText: string;
}

export interface PublishResult {
  platform: SocialPlatform;
  status: PublishStatus;
  postUrl: string | null;
  error: string | null;
}

export const SOCIAL_PLATFORMS: readonly SocialPlatform[] = [
  'FACEBOOK',
  'INSTAGRAM',
  'X',
  'LINKEDIN',
  'REDDIT',
  'WHATSAPP',
];
