/**
 * Public OAuth identifiers shipped in the browser bundle.
 *
 * Only values that are intentionally public (client IDs / app IDs) live here.
 * Secrets stay on the backend and are read from environment variables in the
 * Vercel Function at `api/oauth/token.ts` — never imported into Angular code.
 *
 * Safe to commit. Update IDs alongside the matching env vars in Vercel:
 *   FB_APP_ID, FB_APP_SECRET
 *   LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET
 *   REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET
 */

export interface OAuthPublicConfig {
  facebook: { appId: string };
  instagram: { appId: string };
  linkedin: { clientId: string };
  reddit: { clientId: string };
}

export const OAUTH_PUBLIC_CONFIG: OAuthPublicConfig = {
  facebook: { appId: '27003303995956153' },
  instagram: { appId: '27003303995956153' },
  linkedin: { clientId: '86zeipeeumbfjr' },
  reddit: { clientId: 'FILL_REDDIT_CLIENT_ID' },
};
