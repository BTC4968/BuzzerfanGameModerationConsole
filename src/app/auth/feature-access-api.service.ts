import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../system-config/config/api.config';
import { FeatureAccessMap } from './feature-access';

interface FeatureAccessResponse {
  readonly access: Record<string, readonly string[]>;
  readonly updatedAt: string;
}

interface UpdateFeatureAccessRequest {
  readonly access: FeatureAccessMap;
}

@Injectable({ providedIn: 'root' })
export class FeatureAccessApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${SYSTEM_CONFIG_API_BASE_URL}/api/feature-access`;

  get$(): Observable<FeatureAccessResponse> {
    return defer(() => this.http.get<FeatureAccessResponse>(this.base));
  }

  put$(access: FeatureAccessMap): Observable<FeatureAccessResponse> {
    return defer(() => this.http.put<FeatureAccessResponse>(this.base, { access } satisfies UpdateFeatureAccessRequest));
  }
}
