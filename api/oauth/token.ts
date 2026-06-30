/**
 * OAuth code-for-token exchange. Runs as a Vercel Function so the client
 * secret stays out of the browser bundle.
 *
 * Request:
 *   POST /api/oauth/token
 *   { "platform": "FACEBOOK" | "INSTAGRAM" | "LINKEDIN" | "REDDIT",
 *     "code": "<auth code from the provider redirect>",
 *     "redirectUri": "<the redirect uri used in the authorize call>",
 *     "codeVerifier": "<PKCE code verifier, optional>" }
 *
 * Response (success):
 *   200 { "accessToken": string, "tokenType": string, "expiresIn": number }
 *
 * Response (error):
 *   4xx/5xx { "error": string }
 *
 * Environment variables required (set in the Vercel project):
 *   FB_APP_ID, FB_APP_SECRET           shared between Facebook + Instagram
 *   LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET
 *   REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';

type Platform = 'FACEBOOK' | 'INSTAGRAM' | 'LINKEDIN' | 'REDDIT';

interface ExchangeBody {
  platform?: Platform;
  code?: string;
  redirectUri?: string;
  codeVerifier?: string;
}

interface NormalisedToken {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const body = (req.body ?? {}) as ExchangeBody;
  const { platform, code, redirectUri, codeVerifier } = body;

  if (platform === undefined || code === undefined || redirectUri === undefined) {
    res.status(400).json({ error: 'Missing required fields: platform, code, redirectUri.' });
    return;
  }

  try {
    let token: NormalisedToken;
    switch (platform) {
      case 'FACEBOOK':
      case 'INSTAGRAM':
        token = await exchangeMeta(code, redirectUri);
        break;
      case 'LINKEDIN':
        token = await exchangeLinkedin(code, redirectUri);
        break;
      case 'REDDIT':
        token = await exchangeReddit(code, redirectUri, codeVerifier);
        break;
      default:
        res.status(400).json({ error: `Unsupported platform: ${platform as string}.` });
        return;
    }
    res.status(200).json(token);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown token exchange error';
    res.status(502).json({ error: message });
  }
}

async function exchangeMeta(code: string, redirectUri: string): Promise<NormalisedToken> {
  const appId = requireEnv('FB_APP_ID');
  const appSecret = requireEnv('FB_APP_SECRET');
  const params = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code,
  });
  const url = `https://graph.facebook.com/v21.0/oauth/access_token?${params.toString()}`;
  const response = await fetch(url, { method: 'GET' });
  const payload = (await response.json()) as {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
    error?: { message?: string };
  };
  if (!response.ok || payload.error !== undefined || payload.access_token === undefined) {
    throw new Error(payload.error?.message ?? `Meta token exchange failed (HTTP ${response.status}).`);
  }
  return {
    accessToken: payload.access_token,
    tokenType: payload.token_type ?? 'Bearer',
    expiresIn: payload.expires_in ?? 0,
  };
}

async function exchangeLinkedin(code: string, redirectUri: string): Promise<NormalisedToken> {
  const clientId = requireEnv('LINKEDIN_CLIENT_ID');
  const clientSecret = requireEnv('LINKEDIN_CLIENT_SECRET');
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });
  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const payload = (await response.json()) as {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
    error_description?: string;
  };
  if (!response.ok || payload.access_token === undefined) {
    throw new Error(payload.error_description ?? `LinkedIn token exchange failed (HTTP ${response.status}).`);
  }
  return {
    accessToken: payload.access_token,
    tokenType: payload.token_type ?? 'Bearer',
    expiresIn: payload.expires_in ?? 0,
  };
}

async function exchangeReddit(
  code: string,
  redirectUri: string,
  codeVerifier: string | undefined,
): Promise<NormalisedToken> {
  const clientId = requireEnv('REDDIT_CLIENT_ID');
  const clientSecret = requireEnv('REDDIT_CLIENT_SECRET');
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });
  if (codeVerifier !== undefined) {
    body.set('code_verifier', codeVerifier);
  }
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      authorization: `Basic ${basicAuth}`,
      'user-agent': 'buzzer-publishing/0.1 by /u/No_Finding_2029',
    },
    body: body.toString(),
  });
  const payload = (await response.json()) as {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
    error?: string;
  };
  if (!response.ok || payload.access_token === undefined) {
    throw new Error(payload.error ?? `Reddit token exchange failed (HTTP ${response.status}).`);
  }
  return {
    accessToken: payload.access_token,
    tokenType: payload.token_type ?? 'Bearer',
    expiresIn: payload.expires_in ?? 0,
  };
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
