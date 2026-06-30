import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../config/api.config';
import {
  Configuration,
  CreateConfigurationInput,
  UpdateConfigurationInput,
} from '../models/configuration.model';

@Injectable({ providedIn: 'root' })
export class ConfigurationApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${SYSTEM_CONFIG_API_BASE_URL}/api/configurations`;

  list$(): Observable<readonly Configuration[]> {
    return defer(() => this.http.get<readonly Configuration[]>(this.base));
  }

  get$(id: string): Observable<Configuration> {
    return defer(() => this.http.get<Configuration>(`${this.base}/${id}`));
  }

  create$(input: CreateConfigurationInput): Observable<Configuration> {
    return defer(() => this.http.post<Configuration>(this.base, input));
  }

  update$(id: string, patch: UpdateConfigurationInput): Observable<Configuration> {
    return defer(() => this.http.put<Configuration>(`${this.base}/${id}`, patch));
  }

  remove$(id: string): Observable<void> {
    return defer(() => this.http.delete<void>(`${this.base}/${id}`));
  }
}
