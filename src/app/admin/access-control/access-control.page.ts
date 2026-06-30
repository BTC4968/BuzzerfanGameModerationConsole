import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { FeatureAccessApi } from '../../auth/feature-access-api.service';
import { FeatureAccessService } from '../../auth/feature-access.service';
import {
  FEATURE_KEYS,
  FeatureAccessMap,
  FeatureKey,
} from '../../auth/feature-access';
import { AUTH_ROLES, AuthRole } from '../../auth/role-access';
import { SwitchComponent } from '../../shared/components/switch/switch.component';

const FEATURE_LABELS: Record<FeatureKey, string> = {
  sports: 'Sports',
  'live-match-console': 'Live Match Console',
  'game-mapper': 'Game Mapper',
  organisation: 'Organisation',
  tournaments: 'Tournaments',
  'arena-set': 'Arena Set',
  publishing: 'Publishing',
  payments: 'Payments',
  'system-config': 'System Config',
  'config-requests': 'Config Requests',
  'style-guide': 'Style Guide',
};

const ROLE_LABELS: Record<AuthRole, string> = {
  admin: 'Admin',
  content_moderator: 'Content moderator',
  organisation: 'Organisation',
  'regular user': 'Regular user',
};

@Component({
  selector: 'app-access-control-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SwitchComponent],
  templateUrl: './access-control.page.html',
  styleUrls: ['../shared/admin-page.scss', './access-control.page.scss'],
})
export class AccessControlPage {
  private readonly api = inject(FeatureAccessApi);
  private readonly featureAccess = inject(FeatureAccessService);

  protected readonly features = FEATURE_KEYS;
  protected readonly roles = AUTH_ROLES;
  protected readonly selectedRole = signal<AuthRole>(AUTH_ROLES[0]);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly draft = signal<FeatureAccessMap>(this.cloneMap(this.featureAccess.access()));

  protected readonly dirty = computed(() => !this.sameMap(this.draft(), this.featureAccess.access()));
  protected readonly selectedRoleLabel = computed(() => this.labelForRole(this.selectedRole()));
  protected readonly selectedRoleCount = computed(() => this.enabledCount(this.selectedRole(), this.draft()));

  protected readonly statusText = computed(() => {
    if (this.saving()) {
      return 'Saving';
    }
    if (this.error()) {
      return 'Save failed';
    }
    return this.dirty() ? 'Unsaved changes' : this.saved() ? 'Saved' : 'Ready';
  });

  protected labelForFeature(key: FeatureKey): string {
    return FEATURE_LABELS[key];
  }

  protected labelForRole(role: AuthRole): string {
    return ROLE_LABELS[role];
  }

  protected setRole(role: AuthRole): void {
    this.selectedRole.set(role);
  }

  protected isAllowed(feature: FeatureKey, role: AuthRole): boolean {
    return this.draft()[feature].includes(role);
  }

  protected toggle(feature: FeatureKey, checked: boolean): void {
    const role = this.selectedRole();
    this.draft.update((current) => ({
      ...current,
      [feature]: checked ? this.withRole(current[feature], role) : current[feature].filter((item) => item !== role),
    }));
    this.saved.set(false);
    this.error.set(null);
  }

  protected reset(): void {
    this.draft.set(this.cloneMap(this.featureAccess.access()));
    this.saved.set(false);
    this.error.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    try {
      await firstValueFrom(this.api.put$(this.normaliseMap(this.draft())));
      await firstValueFrom(this.featureAccess.load$());
      this.draft.set(this.cloneMap(this.featureAccess.access()));
      this.saved.set(true);
    } catch {
      this.error.set('Could not save access changes.');
    } finally {
      this.saving.set(false);
    }
  }

  protected trackFeature(_index: number, feature: FeatureKey): FeatureKey {
    return feature;
  }

  protected trackRole(_index: number, role: AuthRole): AuthRole {
    return role;
  }

  protected enabledCount(role: AuthRole, map: FeatureAccessMap): number {
    return FEATURE_KEYS.filter((key) => map[key].includes(role)).length;
  }

  private cloneMap(map: FeatureAccessMap): FeatureAccessMap {
    return FEATURE_KEYS.reduce(
      (acc, key) => {
        acc[key] = [...map[key]];
        return acc;
      },
      {} as Record<FeatureKey, readonly AuthRole[]>,
    ) as FeatureAccessMap;
  }

  private normaliseMap(map: FeatureAccessMap): FeatureAccessMap {
    return FEATURE_KEYS.reduce(
      (acc, key) => {
        acc[key] = AUTH_ROLES.filter((role) => map[key].includes(role));
        return acc;
      },
      {} as Record<FeatureKey, readonly AuthRole[]>,
    ) as FeatureAccessMap;
  }

  private withRole(current: readonly AuthRole[], role: AuthRole): readonly AuthRole[] {
    return AUTH_ROLES.filter((item) => item === role || current.includes(item));
  }

  private sameMap(left: FeatureAccessMap, right: FeatureAccessMap): boolean {
    return FEATURE_KEYS.every((key) => this.sameRoles(left[key], right[key]));
  }

  private sameRoles(left: readonly AuthRole[], right: readonly AuthRole[]): boolean {
    return left.length === right.length && left.every((role) => right.includes(role));
  }
}
