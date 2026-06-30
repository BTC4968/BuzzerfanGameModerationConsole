/**
 * Per-developer OAuth credentials.
 *
 * 1. Copy this file to `oauth-credentials.ts` in the same directory.
 * 2. Fill the placeholders with values from each platform's developer console.
 * 3. Never commit `oauth-credentials.ts` — it is gitignored.
 * 4. Before production, the secret values must move server-side. The current
 *    setup is dev-only and exposes secrets to the browser bundle.
 */

import { OAuthPlatformCredentials } from './oauth-credentials.model';

export const OAUTH_CREDENTIALS: OAuthPlatformCredentials = {
  facebook: {
    appId: 'FILL_FACEBOOK_APP_ID',
    appSecret: 'FILL_FACEBOOK_APP_SECRET',
  },
  instagram: {
    appId: 'FILL_FACEBOOK_APP_ID',
    appSecret: 'FILL_FACEBOOK_APP_SECRET',
  },
  linkedin: {
    clientId: 'FILL_LINKEDIN_CLIENT_ID',
    clientSecret: 'FILL_LINKEDIN_CLIENT_SECRET',
  },
  reddit: {
    clientId: 'FILL_REDDIT_CLIENT_ID',
    clientSecret: 'FILL_REDDIT_CLIENT_SECRET',
  },
};
