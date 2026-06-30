import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { defer, Observable } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';

export interface SchedulingRuleContract {
  readonly id: string;
  readonly scope: 'team' | 'referee' | 'venue';
  readonly kind: 'same-day-exclusion' | 'time-overlap' | 'min-gap';
  readonly gapMinutes?: number;
  readonly description?: string;
}

export interface SchedulingRulesResponse {
  readonly defaults: {
    readonly matchDurationMin: number;
    readonly venueBufferMin: number;
    readonly slotIntervalMin: number;
  };
  readonly rules: readonly SchedulingRuleContract[];
}

export interface SchedulingAssignmentInput {
  readonly matchId: string;
  readonly homeTeamId: string | null;
  readonly awayTeamId: string | null;
  readonly venueId: string;
  readonly refereeId: string | null;
  readonly start: string;
  readonly end: string;
}

export interface SchedulingValidationRequest {
  readonly assignments: readonly SchedulingAssignmentInput[];
}

export interface SchedulingViolation {
  readonly ruleId: string;
  readonly scope: 'team' | 'referee' | 'venue';
  readonly message: string;
  readonly matchId: string;
  readonly conflictsWith: string;
}

export interface SchedulingValidationResponse {
  readonly valid: boolean;
  readonly violations: readonly SchedulingViolation[];
}

export interface SchedulingSuggestionRequest {
  readonly matches: readonly {
    readonly id: string;
    readonly homeTeamId: string | null;
    readonly awayTeamId: string | null;
  }[];
  readonly venues: readonly {
    readonly id: string;
    readonly name: string;
    readonly availability: readonly { readonly start: string; readonly end: string }[];
  }[];
  readonly referees: readonly {
    readonly id: string;
    readonly name: string;
    readonly availability: readonly { readonly start: string; readonly end: string }[];
  }[];
  readonly config?: {
    readonly matchDurationMin?: number;
    readonly venueBufferMin?: number;
    readonly slotIntervalMin?: number;
  };
}

export interface SchedulingSuggestionResponse {
  readonly assignments: readonly {
    readonly matchId: string;
    readonly venueId: string;
    readonly venueName: string;
    readonly refereeId: string;
    readonly refereeName: string;
    readonly start: string;
    readonly end: string;
  }[];
  readonly unscheduled: readonly {
    readonly matchId: string;
    readonly reasons: readonly string[];
  }[];
  readonly config: {
    readonly matchDurationMin: number;
    readonly venueBufferMin: number;
    readonly slotIntervalMin: number;
  };
}

@Injectable({ providedIn: 'root' })
export class SchedulingApiService {
  private readonly http = inject(HttpClient);

  getRules$(): Observable<SchedulingRulesResponse> {
    return defer(() =>
      this.http.get<SchedulingRulesResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/scheduling/rules`),
    );
  }

  validate$(body: SchedulingValidationRequest): Observable<SchedulingValidationResponse> {
    return defer(() =>
      this.http.post<SchedulingValidationResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/scheduling/validate`, body),
    );
  }

  suggest$(body: SchedulingSuggestionRequest): Observable<SchedulingSuggestionResponse> {
    return defer(() =>
      this.http.post<SchedulingSuggestionResponse>(`${SYSTEM_CONFIG_API_BASE_URL}/api/scheduling/suggest`, body),
    );
  }
}
