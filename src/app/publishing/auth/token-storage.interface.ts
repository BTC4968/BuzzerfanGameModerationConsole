import { Observable } from 'rxjs';

import { SocialPlatform } from '../models/publishing.model';
import { OAuthToken } from './oauth-token.model';

/**
 * Storage contract for OAuth tokens. Implementations decide encryption,
 * persistence backend, and key rotation. The contract is intentionally
 * narrow so the in-browser EncryptedTokenStorage can be swapped for a
 * DynamoDB-backed implementation later without touching call sites.
 *
 * Backend swap plan: the DynamoDB implementation will call an authenticated
 * Amplify GraphQL mutation per save / load / delete, with row-level access
 * controlled by the signed-in admin's Cognito sub. Encryption moves
 * server-side via KMS so the browser never holds raw key material.
 */
export interface ITokenStorage {
  save$(token: OAuthToken): Observable<void>;
  load$(platform: SocialPlatform): Observable<OAuthToken | null>;
  remove$(platform: SocialPlatform): Observable<void>;
  list$(): Observable<readonly OAuthToken[]>;
  clearAll$(): Observable<void>;
}
