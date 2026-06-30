import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../config/api.config';
import {
  ConfigurationRequest,
  CreateRequestInput,
  RequestStatus,
} from '../models/configuration-request.model';

@Injectable({ providedIn: 'root' })
export class ConfigurationRequestApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${SYSTEM_CONFIG_API_BASE_URL}/api/requests`;

  list$(status?: RequestStatus): Observable<readonly ConfigurationRequest[]> {
    return defer(() => {
      const params = status ? new HttpParams().set('status', status) : undefined;
      return this.http.get<readonly ConfigurationRequest[]>(this.base, { params });
    });
  }

  create$(input: CreateRequestInput): Observable<ConfigurationRequest> {
    return defer(() => this.http.post<ConfigurationRequest>(this.base, input));
  }

  approve$(id: string): Observable<ConfigurationRequest> {
    return defer(() =>
      this.http.put<ConfigurationRequest>(`${this.base}/${id}/approve`, {}),
    );
  }

  reject$(id: string, reason: string): Observable<ConfigurationRequest> {
    return defer(() =>
      this.http.put<ConfigurationRequest>(`${this.base}/${id}/reject`, { reason }),
    );
  }
}
