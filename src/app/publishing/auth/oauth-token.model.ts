import { SocialPlatform } from '../models/publishing.model';

export interface OAuthToken {
  platform: SocialPlatform;
  accessToken: string;
  refreshToken: string | null;
  tokenType: 'Bearer' | string;
  scope: readonly string[];
  expiresAt: string | null;
  obtainedAt: string;
}

export function isExpired(token: OAuthToken, skewSeconds = 30): boolean {
  if (token.expiresAt === null) {
    return false;
  }
  const expiry = Date.parse(token.expiresAt);
  return Number.isNaN(expiry) ? true : expiry - skewSeconds * 1000 <= Date.now();
}
