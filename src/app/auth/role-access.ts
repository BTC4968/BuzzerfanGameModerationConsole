export type AuthRole = 'admin' | 'content_moderator' | 'organisation' | 'regular user';

export const AUTH_ROLES = ['admin', 'content_moderator', 'organisation', 'regular user'] as const;

export const ROLE_LANDING_PATHS: Record<AuthRole, string> = {
  admin: '/publishing',
  content_moderator: '/arena-set',
  organisation: '/organisation',
  'regular user': '/no-access',
};

export function isAuthRole(value: unknown): value is AuthRole {
  return typeof value === 'string' && (AUTH_ROLES as readonly string[]).includes(value);
}

export function landingPathForRole(role: AuthRole | null | undefined): string | null {
  return role ? ROLE_LANDING_PATHS[role] : null;
}

export function canAccessRole(role: AuthRole | null | undefined, allowedRoles: readonly AuthRole[]): boolean {
  return role !== null && role !== undefined && allowedRoles.includes(role);
}
