import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthService } from './auth.service';
import { FeatureAccessService } from './feature-access.service';
import { FeatureKey } from './feature-access';
import { AuthRole } from './role-access';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isAuthenticated() ? true : router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const featureAccess = inject(FeatureAccessService);
  const router = inject(Router);

  return auth.isAuthenticated()
    ? featureAccess.loadIfNeeded$().pipe(map(() => router.createUrlTree([featureAccess.getLandingPath()])))
    : true;
};

export function roleGuard(allowedRoles: readonly AuthRole[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const featureAccess = inject(FeatureAccessService);
    const router = inject(Router);

    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    return auth.canAccessRoles(allowedRoles)
      ? true
      : featureAccess.loadIfNeeded$().pipe(map(() => router.createUrlTree([featureAccess.getLandingPath()])));
  };
}

export const adminGuard = roleGuard(['admin']);
export const adminOrContentModeratorGuard = roleGuard(['admin', 'content_moderator']);
export const adminOrOrganisationGuard = roleGuard(['admin', 'organisation']);

// Gates a route by the runtime-editable feature map instead of a fixed role list, so
// an admin can change which roles reach the feature without a redeploy. Falls back to
// the role landing page when the current role is not allowed.
export function featureGuard(feature: FeatureKey): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const featureAccess = inject(FeatureAccessService);
    const router = inject(Router);

    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    return featureAccess.canAccess(feature)
      ? true
      : featureAccess.loadIfNeeded$().pipe(map(() => router.createUrlTree([featureAccess.getLandingPath()])));
  };
}
