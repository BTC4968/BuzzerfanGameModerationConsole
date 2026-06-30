import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { KpiTileComponent } from '../../../sports/shared/kpi-tile/kpi-tile.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../sports/shared/confirm-dialog/confirm-dialog.component';
import {
  PaymentSettings,
  PeriodStatus,
  RevenueReport,
  Student,
  StudentHistory,
} from '../../models/payment.model';
import { PaymentsApi } from '../../services/payments-api.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

interface StudentRow {
  readonly student: Student;
  readonly monthStatus: PeriodStatus;
  readonly paidMonths: number;
  readonly billableMonths: number;
  readonly totalPaidCents: number;
  readonly paidPercentage: number;
  readonly amountDueCents: number;
  readonly lastPaidAt: string | null;
  readonly joinedAt: string;
  readonly hasAccount: boolean;
}

@Component({
  selector: 'app-payments-page',
  standalone: true,
  imports: [FormsModule, KpiTileComponent, ConfirmDialogComponent, SkeletonComponent, TranslatePipe],
  templateUrl: './payments.page.html',
  styleUrls: ['../../../admin/shared/admin-page.scss', './payments.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsPage implements OnInit {
  private readonly api = inject(PaymentsApi);
  private readonly toast = inject(ToastService);

  protected readonly students = signal<readonly Student[]>([]);
  protected readonly settings = signal<PaymentSettings | null>(null);
  protected readonly revenue = signal<RevenueReport | null>(null);
  protected readonly histories = signal<Record<string, StudentHistory>>({});

  protected readonly selectedMonth = signal<string>(currentPeriod());
  protected readonly query = signal('');
  protected readonly loading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  // Add-student dialog. Split into first/last so the form is not "full name only";
  // they compose into the single name the backend accepts.
  protected readonly addOpen = signal(false);
  protected readonly newStudentFirstName = signal('');
  protected readonly newStudentLastName = signal('');
  protected readonly composedStudentName = computed(() =>
    `${this.newStudentFirstName().trim()} ${this.newStudentLastName().trim()}`.trim(),
  );

  // Edit-student dialog.
  protected readonly editStudent = signal<Student | null>(null);
  protected readonly editFirstName = signal('');
  protected readonly editLastName = signal('');
  protected readonly composedEditName = computed(() =>
    `${this.editFirstName().trim()} ${this.editLastName().trim()}`.trim(),
  );

  // Inline monthly-fee editor.
  protected readonly editingFee = signal(false);
  protected readonly feeEurosDraft = signal('');

  // Mark-paid confirmation.
  protected readonly pendingMarkPaid = signal<StudentRow | null>(null);

  // Remove (deactivate) confirmation.
  protected readonly pendingRemove = signal<Student | null>(null);

  // History drawer.
  protected readonly historyStudent = signal<Student | null>(null);

  protected readonly monthOptions = recentMonths(12);
  protected readonly skeletonRows = [0, 1, 2, 3];

  protected readonly activeStudents = computed(() =>
    this.students().filter((s) => s.active),
  );

  protected readonly rows = computed<readonly StudentRow[]>(() => {
    const month = this.selectedMonth();
    const map = this.histories();
    const q = this.query().trim().toLowerCase();
    const fee = this.settings()?.monthlyFeeCents ?? 0;

    return this.activeStudents()
      .filter((s) => (q.length === 0 ? true : s.name.toLowerCase().includes(q)))
      .map((student) => {
        const periods = map[student.id]?.periods ?? [];
        const monthStatus = periods.find((p) => p.period === month)?.status ?? 'unpaid';
        const paidPeriods = periods.filter((p) => p.status === 'paid');
        const paidMonths = paidPeriods.length;
        const billableMonths = periods.length;
        const totalPaidCents = paidPeriods.reduce((sum, p) => sum + p.amountCents, 0);
        const paidPercentage =
          billableMonths === 0 ? 0 : Math.round((paidMonths / billableMonths) * 100);
        const lastPaidAt =
          paidPeriods
            .map((p) => p.paidAt)
            .filter((d): d is string => !!d)
            .sort()
            .at(-1) ?? null;
        const amountDueCents = monthStatus === 'paid' ? 0 : fee;
        return {
          student,
          monthStatus,
          paidMonths,
          billableMonths,
          totalPaidCents,
          paidPercentage,
          amountDueCents,
          lastPaidAt,
          joinedAt: student.createdAt,
          hasAccount: student.userId !== null,
        };
      });
  });

  protected readonly currency = computed(() => this.settings()?.currency ?? 'EUR');

  protected readonly revenueThisMonthCents = computed(() => {
    const month = this.selectedMonth();
    return this.revenue()?.months.find((m) => m.period === month)?.totalCents ?? 0;
  });

  protected readonly paidThisMonth = computed(
    () => this.rows().filter((r) => r.monthStatus === 'paid').length,
  );

  protected readonly outstandingCents = computed(() =>
    this.rows().reduce((sum, r) => sum + r.amountDueCents, 0),
  );

  protected readonly collectionRate = computed(() => {
    const all = this.rows();
    const paid = all.reduce((sum, r) => sum + r.paidMonths, 0);
    const billable = all.reduce((sum, r) => sum + r.billableMonths, 0);
    return billable === 0 ? 0 : Math.round((paid / billable) * 100);
  });

  protected readonly markPaidConfirm = computed<ConfirmDialogData | null>(() => {
    const row = this.pendingMarkPaid();
    if (!row) return null;
    const fee = this.settings()?.monthlyFeeCents ?? 0;
    return {
      title: `Mark ${row.student.name} paid?`,
      body: `Record the ${this.formatMonth(this.selectedMonth())} fee of ${this.formatMoney(fee)} for ${row.student.name}.`,
      confirmLabel: 'Mark paid',
      cancelLabel: 'Cancel',
      danger: false,
    };
  });

  protected readonly removeConfirm = computed<ConfirmDialogData | null>(() => {
    const student = this.pendingRemove();
    if (!student) return null;
    return {
      title: `Remove ${student.name}?`,
      body: `${student.name} will be deactivated and hidden from the roster. Their payment history is kept.`,
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      danger: true,
    };
  });

  protected readonly historyView = computed<StudentHistory | null>(() => {
    const student = this.historyStudent();
    if (!student) return null;
    return this.histories()[student.id] ?? { studentId: student.id, periods: [] };
  });

  ngOnInit(): void {
    this.loadData();
  }

  protected loadData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      students: this.api.listStudents$(),
      settings: this.api.getSettings$(),
      revenue: this.api.revenueReport$(),
    }).subscribe({
      next: ({ students, settings, revenue }) => {
        this.students.set(students);
        this.settings.set(settings);
        this.revenue.set(revenue);
        this.loadHistories(students.filter((s) => s.active));
      },
      error: (error) => {
        this.handleError(error);
        this.loading.set(false);
      },
    });
  }

  private loadHistories(active: readonly Student[]): void {
    if (active.length === 0) {
      this.histories.set({});
      this.loading.set(false);
      return;
    }
    forkJoin(active.map((s) => this.api.studentHistory$(s.id))).subscribe({
      next: (results) => {
        const map: Record<string, StudentHistory> = {};
        for (const history of results) {
          map[history.studentId] = history;
        }
        this.histories.set(map);
        this.loading.set(false);
      },
      error: (error) => {
        this.handleError(error);
        this.loading.set(false);
      },
    });
  }

  protected setMonth(period: string): void {
    this.selectedMonth.set(period);
  }

  protected openAdd(): void {
    this.newStudentFirstName.set('');
    this.newStudentLastName.set('');
    this.errorMessage.set(null);
    this.addOpen.set(true);
  }

  protected closeAdd(): void {
    this.addOpen.set(false);
  }

  protected confirmAdd(): void {
    const name = this.composedStudentName();
    if (name.length === 0 || this.submitting()) return;
    this.submitting.set(true);
    this.api.createStudent$({ name }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.addOpen.set(false);
        this.toast.success('Student added');
        this.loadData();
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected openEdit(student: Student): void {
    const parts = student.name.trim().split(/\s+/);
    this.editFirstName.set(parts[0] ?? '');
    this.editLastName.set(parts.slice(1).join(' '));
    this.errorMessage.set(null);
    this.editStudent.set(student);
  }

  protected closeEdit(): void {
    this.editStudent.set(null);
  }

  protected saveEdit(): void {
    const student = this.editStudent();
    const name = this.composedEditName();
    if (!student || name.length === 0 || this.submitting()) return;
    this.submitting.set(true);
    this.api.updateStudent$(student.id, { name }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.editStudent.set(null);
        this.toast.success('Student updated');
        this.loadData();
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected requestRemove(student: Student): void {
    this.pendingRemove.set(student);
  }

  protected confirmRemove(): void {
    const student = this.pendingRemove();
    if (!student || this.submitting()) return;
    this.submitting.set(true);
    this.pendingRemove.set(null);
    this.api.updateStudent$(student.id, { active: false }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.toast.success(`${student.name} removed`);
        this.loadData();
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected requestMarkPaid(row: StudentRow): void {
    if (row.monthStatus === 'paid') return;
    this.pendingMarkPaid.set(row);
  }

  protected confirmMarkPaid(): void {
    const row = this.pendingMarkPaid();
    if (!row || this.submitting()) return;
    const period = this.selectedMonth();
    this.submitting.set(true);
    this.pendingMarkPaid.set(null);
    this.api.recordPayment$({ studentId: row.student.id, period }).subscribe({
      next: () => {
        this.toast.success(`${row.student.name} marked paid for ${this.formatMonth(period)}`);
        this.refreshStudent(row.student.id);
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  // After a payment is recorded, pull just that student's history and the
  // revenue totals back so the row and the KPIs stay accurate without a full
  // reload of every student.
  private refreshStudent(studentId: string): void {
    forkJoin({
      history: this.api.studentHistory$(studentId),
      revenue: this.api.revenueReport$(),
    }).subscribe({
      next: ({ history, revenue }) => {
        this.histories.update((map) => ({ ...map, [studentId]: history }));
        this.revenue.set(revenue);
        this.submitting.set(false);
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected openHistory(student: Student): void {
    this.historyStudent.set(student);
  }

  protected closeHistory(): void {
    this.historyStudent.set(null);
  }

  protected onAddBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeAdd();
  }

  protected onEditBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeEdit();
  }

  protected onHistoryBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeHistory();
  }

  protected startEditFee(): void {
    const cents = this.settings()?.monthlyFeeCents ?? 0;
    this.feeEurosDraft.set((cents / 100).toFixed(2));
    this.editingFee.set(true);
  }

  protected cancelEditFee(): void {
    this.editingFee.set(false);
  }

  protected saveFee(): void {
    const euros = Number(this.feeEurosDraft());
    if (!Number.isFinite(euros) || euros < 0 || this.submitting()) return;
    const monthlyFeeCents = Math.round(euros * 100);
    this.submitting.set(true);
    this.api.updateSettings$({ monthlyFeeCents }).subscribe({
      next: (settings) => {
        this.settings.set(settings);
        this.editingFee.set(false);
        this.submitting.set(false);
        this.toast.success('Monthly fee updated');
      },
      error: (error) => {
        this.handleError(error);
        this.submitting.set(false);
      },
    });
  }

  protected formatMoney(cents: number): string {
    return new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: this.currency(),
    }).format(cents / 100);
  }

  protected formatMonth(period: string): string {
    const [year, month] = period.split('-').map(Number);
    if (!year || !month) return period;
    return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  protected formatDate(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  protected studentInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?';
  }

  protected statusPillModifier(status: PeriodStatus): string {
    switch (status) {
      case 'paid':
        return 'admin-page__pill--success';
      case 'pending':
        return 'admin-page__pill--warn';
      case 'unpaid':
        return 'admin-page__pill--danger';
    }
  }

  protected trackByStudent(_index: number, row: StudentRow): string {
    return row.student.id;
  }

  protected trackByPeriod(_index: number, period: { period: string }): string {
    return period.period;
  }

  private handleError(error: unknown): void {
    let message = 'Request failed.';
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const serverErr = (error as { error: { error?: string; message?: string } }).error;
      message = serverErr?.message || serverErr?.error || 'Server error occurred.';
    } else if (error instanceof Error) {
      message = error.message;
    }
    this.errorMessage.set(message);
    this.toast.error(message);
  }
}

function currentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function recentMonths(count: number): readonly string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}
