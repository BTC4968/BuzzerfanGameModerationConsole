import { AuthRole } from './role-access';

// The top-level console features whose role visibility an admin can edit at runtime.
// Each key gates a route + its sidebar/command-palette entry. Keep in sync with the
// backend feature-access module (FEATURE_KEYS).
export const FEATURE_KEYS = [
  'sports',
  'live-match-console',
  'game-mapper',
  'organisation',
  'tournaments',
  'arena-set',
  'publishing',
  'payments',
  'system-config',
  'config-requests',
  'style-guide',
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

export type FeatureAccessMap = Record<FeatureKey, readonly AuthRole[]>;

export const FEATURE_LANDING_PATHS: Record<FeatureKey, string> = {
  sports: '/sports',
  'live-match-console': '/live-match-console',
  'game-mapper': '/game-mapper',
  organisation: '/organisation',
  tournaments: '/tournaments',
  'arena-set': '/arena-set',
  publishing: '/publishing',
  payments: '/payments',
  'system-config': '/system-config',
  'config-requests': '/config-requests',
  'style-guide': '/style-guide',
};

// Defaults mirror the roles previously hardcoded in the guards/sidebar/palette and
// the backend's DEFAULT_FEATURE_ACCESS. Used until the live map loads, and as the
// fallback if the API is unreachable.
export const DEFAULT_FEATURE_ACCESS: FeatureAccessMap = {
  sports: ['admin'],
  'live-match-console': ['admin'],
  'game-mapper': ['admin'],
  organisation: ['admin', 'organisation'],
  tournaments: ['admin'],
  'arena-set': ['admin', 'content_moderator'],
  publishing: ['admin'],
  payments: ['admin'],
  'system-config': ['admin'],
  'config-requests': ['admin'],
  'style-guide': ['admin'],
};

export function isFeatureKey(value: unknown): value is FeatureKey {
  return typeof value === 'string' && (FEATURE_KEYS as readonly string[]).includes(value);
}
