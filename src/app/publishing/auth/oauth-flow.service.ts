import { Injectable } from '@angular/core';

import { SocialPlatform } from '../models/publishing.model';
import { OAuthConfig, PendingAuthorization } from './oauth-config.model';
import { deriveCodeChallenge, generateCodeVerifier, generateState } from './pkce';

const PENDING_KEY = 'buzzer.publishing.oauth.pending';

/**
 * Orchestrates the redirect leg of the OAuth flow. Adapters describe their
 * platform with an OAuthConfig; this service builds the authorize URL,
 * stashes the verifier and state in sessionStorage, and on the way back
 * validates state before handing the code to the adapter for exchange.
 */
@Injectable({ providedIn: 'root' })
export class OAuthFlowService {
  async startAuthorization(config: OAuthConfig, returnTo: string): Promise<string> {
    const verifier = await generateCodeVerifier();
    const state = generateState();
    const pending: PendingAuthorization = {
      platform: config.platform,
      codeVerifier: verifier,
      state,
      startedAt: new Date().toISOString(),
      returnTo,
    };
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: config.scopes.join(' '),
      state,
      ...(config.extraAuthorizeParams ?? {}),
    });

    if (config.usePkce) {
      const challenge = await deriveCodeChallenge(verifier);
      params.set('code_challenge', challenge);
      params.set('code_challenge_method', 'S256');
    }

    return `${config.authorizationEndpoint}?${params.toString()}`;
  }

  consumePending(platform: SocialPlatform, receivedState: string): PendingAuthorization {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (raw === null) {
      throw new Error('No pending OAuth authorization on this device');
    }
    const pending = JSON.parse(raw) as PendingAuthorization;
    if (pending.platform !== platform) {
      throw new Error(`Pending OAuth is for ${pending.platform}, not ${platform}`);
    }
    if (pending.state !== receivedState) {
      throw new Error('OAuth state mismatch - request rejected');
    }
    sessionStorage.removeItem(PENDING_KEY);
    return pending;
  }

  clearPending(): void {
    sessionStorage.removeItem(PENDING_KEY);
  }
}
