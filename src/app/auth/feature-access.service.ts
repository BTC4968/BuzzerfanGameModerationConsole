import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';

import { AuthService } from './auth.service';
import { FeatureAccessApi } from './feature-access-api.service';
import {
  DEFAULT_FEATURE_ACCESS,
  FEATURE_LANDING_PATHS,
  FEATURE_KEYS,
  FeatureAccessMap,
  FeatureKey,
} from './feature-access';
import { AUTH_ROLES, AuthRole, landingPathForRole } from './role-access';

@Injectable({ providedIn: 'root' })
export class FeatureAccessService {
  private readonly auth = inject(AuthService);
  private readonly api = inject(FeatureAccessApi);
  private readonly loadedForUserId = signal<string | null>(null);
  // Starts at the baked-in defaults so guards/nav resolve before the live map loads.
  readonly access = signal<FeatureAccessMap>(DEFAULT_FEATURE_ACCESS);

  constructor() {
    effect(() => {
      const currentUserId = this.auth.currentUser()?.id ?? null;
      if (currentUserId !== this.loadedForUserId()) {
        this.access.set(DEFAULT_FEATURE_ACCESS);
        this.loadedForUserId.set(null);
      }
    });
  }

  // True when the current user's role is allowed to see the feature. Unknown keys
  // and signed-out users are denied.
  canAccess(key: FeatureKey): boolean {
    const role = this.auth.role();
    return role !== null && this.access()[key]?.includes(role);
  }

  getLandingPath(): string {
    const role = this.auth.role();
    if (!role) {
      return '/login';
    }

    if (role !== 'regular user') {
      return landingPathForRole(role) ?? '/login';
    }

    for (const key of Object.keys(FEATURE_LANDING_PATHS) as FeatureKey[]) {
      if (this.canAccess(key)) {
        return FEATURE_LANDING_PATHS[key];
      }
    }

    return '/no-access';
  }

  // Fetches the live map and applies it, layering over the defaults so a missing or
  // junk key falls back safely. Never throws: on error it keeps the defaults so the
  // console stays usable offline.
  load$(): Observable<FeatureAccessMap> {
    return this.api.get$().pipe(
      map((response) => this.normalise(response.access)),
      tap((next) => {
        this.access.set(next);
        this.loadedForUserId.set(this.auth.currentUser()?.id ?? null);
      }),
      catchError(() => of(this.access())),
    );
  }

  loadIfNeeded$(): Observable<FeatureAccessMap> {
    const currentUserId = this.auth.currentUser()?.id ?? null;
    return this.loadedForUserId() === currentUserId ? of(this.access()) : this.load$();
  }

  reset(): void {
    this.access.set(DEFAULT_FEATURE_ACCESS);
    this.loadedForUserId.set(null);
  }

  private normalise(raw: Record<string, readonly string[]> | undefined): FeatureAccessMap {
    const merged = { ...DEFAULT_FEATURE_ACCESS };
    if (raw) {
      for (const key of FEATURE_KEYS) {
        const roles = raw[key];
        if (Array.isArray(roles)) {
          merged[key] = AUTH_ROLES.filter((role): role is AuthRole => roles.includes(role));
        }
      }
    }
    return merged;
  }
}
