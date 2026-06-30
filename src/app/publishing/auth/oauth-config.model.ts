import { SocialPlatform } from '../models/publishing.model';

export interface OAuthConfig {
  platform: SocialPlatform;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  clientId: string;
  redirectUri: string;
  scopes: readonly string[];
  usePkce: boolean;
  extraAuthorizeParams?: Readonly<Record<string, string>>;
}

export interface PendingAuthorization {
  platform: SocialPlatform;
  codeVerifier: string;
  state: string;
  startedAt: string;
  returnTo: string;
}
