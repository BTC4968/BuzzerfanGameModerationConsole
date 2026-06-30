import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../config/api.config';
import { HistoryEntry } from '../models/history-entry.model';

@Injectable({ providedIn: 'root' })
export class HistoryApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${SYSTEM_CONFIG_API_BASE_URL}/api/history`;

  forConfig$(configId: string): Observable<readonly HistoryEntry[]> {
    return defer(() => this.http.get<readonly HistoryEntry[]>(`${this.base}/${configId}`));
  }
}
