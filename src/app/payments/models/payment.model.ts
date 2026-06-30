export type PaymentStatus = 'paid' | 'pending';

// A billable month in a student's history is one of these. 'unpaid' is a month
// the backend considers billable but for which no payment row exists yet.
export type PeriodStatus = 'paid' | 'pending' | 'unpaid';

export interface PaymentSettings {
  readonly id: string;
  readonly monthlyFeeCents: number;
  readonly currency: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface Student {
  readonly id: string;
  readonly name: string;
  readonly active: boolean;
  readonly userId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface Payment {
  readonly id: string;
  readonly studentId: string;
  readonly period: string;
  readonly amountCents: number;
  readonly currency: string;
  readonly status: PaymentStatus;
  readonly paidAt: string | null;
  readonly stripePaymentIntentId: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface StudentHistoryPeriod {
  readonly period: string;
  readonly status: PeriodStatus;
  readonly amountCents: number;
  readonly paidAt: string | null;
}

export interface StudentHistory {
  readonly studentId: string;
  readonly periods: readonly StudentHistoryPeriod[];
}

export interface RevenueMonth {
  readonly period: string;
  readonly totalCents: number;
  readonly count: number;
}

export interface RevenueReport {
  readonly currency: string;
  readonly totalCents: number;
  readonly months: readonly RevenueMonth[];
}

export interface CreateStudentInput {
  readonly name: string;
}

export interface UpdateStudentInput {
  readonly name?: string;
  readonly active?: boolean;
}

export interface RecordPaymentInput {
  readonly studentId: string;
  readonly period: string;
}

export interface UpdatePaymentSettingsInput {
  readonly monthlyFeeCents: number;
}
