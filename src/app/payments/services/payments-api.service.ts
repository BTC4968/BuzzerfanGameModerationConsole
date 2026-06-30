import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';
import {
  CreateStudentInput,
  Payment,
  PaymentSettings,
  RecordPaymentInput,
  RevenueReport,
  Student,
  StudentHistory,
  UpdatePaymentSettingsInput,
  UpdateStudentInput,
} from '../models/payment.model';

@Injectable({ providedIn: 'root' })
export class PaymentsApi {
  private readonly http = inject(HttpClient);
  private readonly base = SYSTEM_CONFIG_API_BASE_URL;

  listStudents$(): Observable<readonly Student[]> {
    return defer(() => this.http.get<readonly Student[]>(`${this.base}/api/students`));
  }

  createStudent$(input: CreateStudentInput): Observable<Student> {
    return defer(() => this.http.post<Student>(`${this.base}/api/students`, input));
  }

  updateStudent$(id: string, patch: UpdateStudentInput): Observable<Student> {
    return defer(() => this.http.patch<Student>(`${this.base}/api/students/${id}`, patch));
  }

  studentHistory$(id: string): Observable<StudentHistory> {
    return defer(() => this.http.get<StudentHistory>(`${this.base}/api/students/${id}/payments`));
  }

  getSettings$(): Observable<PaymentSettings> {
    return defer(() => this.http.get<PaymentSettings>(`${this.base}/api/payment-settings`));
  }

  updateSettings$(patch: UpdatePaymentSettingsInput): Observable<PaymentSettings> {
    return defer(() =>
      this.http.patch<PaymentSettings>(`${this.base}/api/payment-settings`, patch),
    );
  }

  recordPayment$(input: RecordPaymentInput): Observable<Payment> {
    return defer(() => this.http.post<Payment>(`${this.base}/api/payments`, input));
  }

  revenueReport$(period?: string): Observable<RevenueReport> {
    const suffix = period ? `?period=${period}` : '';
    return defer(() =>
      this.http.get<RevenueReport>(`${this.base}/api/payments/reports/revenue${suffix}`),
    );
  }
}
