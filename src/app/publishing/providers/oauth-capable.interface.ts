import { Observable } from 'rxjs';

import { OAuthConfig } from '../auth/oauth-config.model';
import { OAuthToken } from '../auth/oauth-token.model';
import { SocialProvider } from './social-provider.interface';

/**
 * Marker interface for providers that go through a redirect-based OAuth
 * authorisation. Lets the OAuthCoordinator narrow the registry result and
 * keeps non-OAuth providers (e.g. an API-key only stub) compatible with
 * the same registry.
 */
export interface OAuthCapableProvider extends SocialProvider {
  oauthConfig(): OAuthConfig;
  exchangeCode$(code: string, codeVerifier: string): Observable<OAuthToken>;
}

export function isOAuthCapable(value: SocialProvider): value is OAuthCapableProvider {
  return (
    typeof (value as Partial<OAuthCapableProvider>).oauthConfig === 'function' &&
    typeof (value as Partial<OAuthCapableProvider>).exchangeCode$ === 'function'
  );
}
