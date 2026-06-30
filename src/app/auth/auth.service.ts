import { HttpClient } from '@angular/common/http';
import { Injectable, Injector, computed, inject, signal } from '@angular/core';
import { Observable, defer, map, tap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { readSafeStorage, writeSafeStorage } from '../shell/storage/safe-storage';
import { SYSTEM_CONFIG_API_BASE_URL } from '../system-config/config/api.config';
import { FeatureAccessService } from './feature-access.service';
import { AuthRole, canAccessRole, isAuthRole } from './role-access';

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: AuthRole;
}

interface BackendUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly role: string;
}

interface LoginResponse {
  readonly user: BackendUser;
  readonly token: string;
}

const TOKEN_STORAGE_KEY = 'buzzer.console.auth.token';
const USER_STORAGE_KEY = 'buzzer.console.auth.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly injector = inject(Injector);
  private readonly view = typeof window === 'undefined' ? null : window;

  private readonly restoredSession = this.restoreSession();
  private readonly tokenSignal = signal<string | null>(this.restoredSession.token);
  readonly currentUser = signal<AuthUser | null>(this.restoredSession.user);
  readonly role = computed(() => this.currentUser()?.role ?? null);
  readonly isAuthenticated = computed(() => this.tokenSignal() !== null);
  readonly isAdmin = computed(() => this.role() === 'admin');
  readonly isContentModerator = computed(() => this.role() === 'content_moderator');
  readonly isOrganisation = computed(() => this.role() === 'organisation');
  readonly currentUserInitial = computed(() => {
    const user = this.currentUser();
    return (user?.displayName?.trim()[0] ?? user?.email?.trim()[0] ?? 'A').toUpperCase();
  });

  getToken(): string | null {
    return this.tokenSignal();
  }

  canAccessRoles(allowedRoles: readonly AuthRole[]): boolean {
    return canAccessRole(this.role(), allowedRoles);
  }

  register$(displayName: string, email: string, password: string): Observable<AuthUser> {
    return defer(() =>
      this.http.post<LoginResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/auth/register`, {
        name: displayName,
        email,
        password,
      }),
    ).pipe(
      map((response) => this.fromBackendUser(response.user)),
      catchError((error: unknown) => throwError(() => this.toError(error))),
    );
  }

  signIn$(email: string, password: string): Observable<AuthUser> {
    return defer(() =>
      this.http.post<LoginResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/auth/login`, {
        email,
        password,
      }),
    ).pipe(
      map((response) => ({
        user: this.fromBackendUser(response.user),
        token: response.token,
      })),
      tap(({ user, token }) => this.applySession(user, token)),
      map(({ user }) => user),
      catchError((error: unknown) => throwError(() => this.toError(error))),
    );
  }

  me$(): Observable<AuthUser> {
    return defer(() =>
      this.http.get<BackendUser>(`${SYSTEM_CONFIG_API_BASE_URL}/api/auth/me`),
    ).pipe(
      map((user) => this.fromBackendUser(user)),
      tap((user) => this.currentUser.set(user)),
    );
  }

  signOut(): void {
    this.tokenSignal.set(null);
    this.currentUser.set(null);
    this.injector.get(FeatureAccessService).reset();

    if (!this.view) {
      return;
    }

    try {
      this.view.localStorage.removeItem(TOKEN_STORAGE_KEY);
      this.view.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      try {
        this.view.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        this.view.sessionStorage.removeItem(USER_STORAGE_KEY);
      } catch {
        // Ignore storage errors so logout still succeeds locally.
      }
    }
  }

  private fromBackendUser(user: BackendUser): AuthUser {
    if (!isAuthRole(user.role)) {
      throw new Error(`Unsupported role: ${user.role}`);
    }
    return {
      id: user.id,
      email: user.email,
      displayName: user.name,
      role: user.role,
    };
  }

  private applySession(user: AuthUser, token: string): void {
    this.tokenSignal.set(token);
    this.currentUser.set(user);
    writeSafeStorage(this.view, TOKEN_STORAGE_KEY, token);
    writeSafeStorage(this.view, USER_STORAGE_KEY, JSON.stringify(user));
  }

  private restoreSession(): { token: string | null; user: AuthUser | null } {
    const token = readSafeStorage(this.view, TOKEN_STORAGE_KEY);
    const raw = readSafeStorage(this.view, USER_STORAGE_KEY);
    if (!token || !raw) {
      this.clearStoredSession();
      return { token: null, user: null };
    }
    try {
      const parsed = JSON.parse(raw) as Partial<AuthUser> & { role?: unknown };
      if (
        typeof parsed.id !== 'string' ||
        typeof parsed.email !== 'string' ||
        typeof parsed.displayName !== 'string' ||
        !isAuthRole(parsed.role)
      ) {
        this.clearStoredSession();
        return { token: null, user: null };
      }
      return {
        token,
        user: {
          id: parsed.id,
          email: parsed.email,
          displayName: parsed.displayName,
          role: parsed.role,
        },
      };
    } catch {
      this.clearStoredSession();
      return { token: null, user: null };
    }
  }

  private clearStoredSession(): void {
    if (!this.view) {
      return;
    }

    try {
      this.view.localStorage.removeItem(TOKEN_STORAGE_KEY);
      this.view.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      try {
        this.view.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        this.view.sessionStorage.removeItem(USER_STORAGE_KEY);
      } catch {
        // Ignore storage errors so restore can fail closed.
      }
    }
  }

  private toError(error: unknown): Error {
    const body = this.extractErrorBody(error);
    if (body) {
      return new Error(body);
    }
    if (error instanceof Error) {
      return error;
    }
    return new Error('Unable to sign in.');
  }

  private extractErrorBody(error: unknown): string | null {
    if (typeof error !== 'object' || error === null) {
      return null;
    }
    const outer = (error as { error?: unknown }).error;
    if (typeof outer === 'string') {
      return outer;
    }
    if (typeof outer === 'object' && outer !== null) {
      const shaped = outer as { message?: unknown; error?: { message?: unknown } };
      if (typeof shaped.message === 'string') {
        return shaped.message;
      }
      if (typeof shaped.error?.message === 'string') {
        return shaped.error.message;
      }
    }
    const direct = (error as { message?: unknown }).message;
    return typeof direct === 'string' ? direct : null;
  }
}
