import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../auth/auth.service';
import { ConfigurationApi } from '../../../system-config/services/configuration-api.service';
import { ConfigurationRequestApi } from '../../../system-config/services/configuration-request-api.service';
import { ConfigRequestListPage } from './config-request-list.page';
import { ConfigurationRequest } from '../../../system-config/models/configuration-request.model';
import { Configuration } from '../../../system-config/models/configuration.model';
import { signal } from '@angular/core';

describe('ConfigRequestListPage', () => {
  let fixture: ComponentFixture<ConfigRequestListPage>;
  let element: HTMLElement;

  // Mock Data
  const mockConfigs: readonly Configuration[] = [
    {
      id: 'config-1',
      key: 'features.enable_beta',
      configuration: '{"enabled": false}',
      description: 'Beta features toggle',
      available: true,
      hasPendingRequest: false,
      pendingRequestId: null,
      createdBy: 'admin@buzzer.dev',
      createdAt: '2026-05-28T10:00:00Z',
      updatedAt: '2026-05-28T10:00:00Z',
    },
    {
      id: 'config-2',
      key: 'limits.max_users',
      configuration: '100',
      description: 'Maximum parallel users allowed',
      available: true,
      hasPendingRequest: false,
      pendingRequestId: null,
      createdBy: 'admin@buzzer.dev',
      createdAt: '2026-05-28T10:00:00Z',
      updatedAt: '2026-05-28T10:00:00Z',
    },
  ];

  const mockRequests: readonly ConfigurationRequest[] = [
    {
      id: 'req-1',
      configurationId: 'config-1',
      newValue: '{"enabled": true}',
      newNote: 'Enabling beta feature for marketing event',
      previousValue: '{"enabled": false}',
      previousNote: 'Beta features toggle',
      status: 'pending',
      requestedBy: 'user@buzzer.dev',
      reviewedBy: null,
      rejectionReason: null,
      createdAt: '2026-05-29T08:00:00Z',
      updatedAt: '2026-05-29T08:00:00Z',
    },
    {
      id: 'req-2',
      configurationId: 'config-2',
      newValue: '200',
      newNote: 'Increase limits due to high traffic expectations',
      previousValue: '100',
      previousNote: 'Maximum parallel users allowed',
      status: 'pending',
      requestedBy: 'user2@buzzer.dev',
      reviewedBy: null,
      rejectionReason: null,
      createdAt: '2026-05-29T09:00:00Z',
      updatedAt: '2026-05-29T09:00:00Z',
    },
    {
      id: 'req-3',
      configurationId: 'config-1',
      newValue: '{"enabled": false}',
      newNote: 'Revert beta enable request',
      previousValue: '{"enabled": true}',
      previousNote: 'Enabling beta feature for marketing event',
      status: 'approved',
      requestedBy: 'admin@buzzer.dev',
      reviewedBy: 'admin@buzzer.dev',
      rejectionReason: null,
      createdAt: '2026-05-29T09:30:00Z',
      updatedAt: '2026-05-29T09:30:00Z',
    },
    {
      id: 'req-4',
      configurationId: 'config-2',
      newValue: '500',
      newNote: 'Huge user limits increase',
      previousValue: '100',
      previousNote: 'Maximum parallel users allowed',
      status: 'rejected',
      requestedBy: 'user@buzzer.dev',
      reviewedBy: 'admin@buzzer.dev',
      rejectionReason: 'Value exceeds safe server capability',
      createdAt: '2026-05-29T09:45:00Z',
      updatedAt: '2026-05-29T09:45:00Z',
    },
  ];

  // Spy definitions
  let configApiSpy: { list$: ReturnType<typeof vi.fn> };
  let requestApiSpy: {
    list$: ReturnType<typeof vi.fn>;
    approve$: ReturnType<typeof vi.fn>;
    reject$: ReturnType<typeof vi.fn>;
  };
  let authServiceSpy: {
    isAdmin: typeof isAdminSignal;
  };
  const isAdminSignal = signal(true);

  beforeEach(async () => {
    configApiSpy = {
      list$: vi.fn().mockReturnValue(of(mockConfigs)),
    };

    requestApiSpy = {
      list$: vi.fn().mockReturnValue(of(mockRequests)),
      approve$: vi.fn().mockReturnValue(of(mockRequests[0])), // will override as needed
      reject$: vi.fn().mockReturnValue(of(mockRequests[0])),  // will override as needed
    };

    isAdminSignal.set(true);
    authServiceSpy = {
      isAdmin: isAdminSignal,
    };

    await TestBed.configureTestingModule({
      imports: [ConfigRequestListPage],
      providers: [
        provideRouter([]),
        { provide: ConfigurationApi, useValue: configApiSpy },
        { provide: ConfigurationRequestApi, useValue: requestApiSpy },
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfigRequestListPage);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('renders the header and stats correctly on init', () => {
    const title = element.querySelector('.admin-page__title');
    expect(title?.textContent).toContain('Configuration Requests');

    // Counts check: pending=2, approved=1, rejected=1
    // Filter is 'pending' by default, so pending count card is rendered
    const metrics = element.querySelectorAll('.admin-page__metric-value');
    expect(metrics[0]?.textContent).toContain('2'); // Pending
    expect(metrics[1]?.textContent).toContain('1'); // Approved
    expect(metrics[2]?.textContent).toContain('1'); // Rejected
  });

  it('renders pending requests by default', () => {
    // Only pending requests should be in the list
    const rows = element.querySelectorAll('.admin-page__table .admin-page__row:not(.admin-page__row--head)');
    expect(rows.length).toBe(2);

    // Verify key translation from config list
    expect(rows[0].textContent).toContain('features.enable_beta');
    expect(rows[1].textContent).toContain('limits.max_users');

    expect(rows[0].textContent).toContain('user@buzzer.dev');
    expect(rows[1].textContent).toContain('user2@buzzer.dev');
  });

  it('filters requests via status chips', async () => {
    const chips = element.querySelectorAll('.admin-page__chip');
    
    // Approved chip
    (chips[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    let rows = element.querySelectorAll('.admin-page__table .admin-page__row:not(.admin-page__row--head)');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('features.enable_beta');
    expect(rows[0].textContent).toContain('admin@buzzer.dev');

    // Rejected chip
    (chips[2] as HTMLButtonElement).click();
    fixture.detectChanges();
    rows = element.querySelectorAll('.admin-page__table .admin-page__row:not(.admin-page__row--head)');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('limits.max_users');
    expect(rows[0].textContent).toContain('user@buzzer.dev');

    // All chip
    (chips[3] as HTMLButtonElement).click();
    fixture.detectChanges();
    rows = element.querySelectorAll('.admin-page__table .admin-page__row:not(.admin-page__row--head)');
    expect(rows.length).toBe(4);
  });

  it('filters requests via query search input', () => {
    // Switch to All status
    const chips = element.querySelectorAll('.admin-page__chip');
    (chips[3] as HTMLButtonElement).click();
    fixture.detectChanges();

    const searchInput = element.querySelector('.admin-page__search') as HTMLInputElement;
    expect(searchInput).not.toBeNull();

    // Search by key
    searchInput.value = 'limits';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    let rows = element.querySelectorAll('.admin-page__table .admin-page__row:not(.admin-page__row--head)');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('limits.max_users');

    // Search by note/description
    searchInput.value = 'marketing';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    rows = element.querySelectorAll('.admin-page__table .admin-page__row:not(.admin-page__row--head)');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('features.enable_beta');
  });

  it('shows side-by-side JSON comparison modal when Review is clicked', async () => {
    // Click Review on the first pending request
    const reviewBtn = element.querySelector('.requests-table__actions button') as HTMLButtonElement;
    reviewBtn.click();
    fixture.detectChanges();

    // Verify modal is open
    const modal = element.querySelector('.modal');
    expect(modal).not.toBeNull();
    expect(modal?.querySelector('.modal__title')?.textContent).toContain('Review Configuration Request');
    expect(modal?.querySelector('.modal__subtitle')?.textContent).toContain('features.enable_beta');
    expect(modal?.textContent).toContain('Enabling beta feature for marketing event');

    // Check JSON Diffs
    const jsonPanes = modal?.querySelectorAll('.json-diff__pre');
    expect(jsonPanes?.length).toBe(2);
    expect(jsonPanes?.[0].textContent).toContain('"enabled": false');
    expect(jsonPanes?.[1].textContent).toContain('"enabled": true');
  });

  it('performs approval correctly when Approve is clicked as Admin', async () => {
    const approvedRequest: ConfigurationRequest = {
      ...mockRequests[0],
      status: 'approved',
      reviewedBy: 'admin@buzzer.dev',
    };
    requestApiSpy.approve$.mockReturnValue(of(approvedRequest));

    // Open Modal
    const reviewBtn = element.querySelector('.requests-table__actions button') as HTMLButtonElement;
    reviewBtn.click();
    fixture.detectChanges();

    const approveBtn = element.querySelector('.modal__actions button.admin-page__btn--primary') as HTMLButtonElement;
    expect(approveBtn).not.toBeNull();
    approveBtn.click();
    fixture.detectChanges();

    // Confirm dialog should be visible
    expect(element.querySelector('app-confirm-dialog')).not.toBeNull();
    expect(requestApiSpy.approve$).not.toHaveBeenCalled();

    // Test Cancel
    let confirmButtons = element.querySelectorAll('app-confirm-dialog .confirm__btn');
    (confirmButtons[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('app-confirm-dialog')).toBeNull();

    // Click Approve again
    const reQueriedApproveBtn = element.querySelector('.modal__actions button.admin-page__btn--primary') as HTMLButtonElement;
    reQueriedApproveBtn.click();
    fixture.detectChanges();

    // Test Confirm
    confirmButtons = element.querySelectorAll('app-confirm-dialog .confirm__btn');
    (confirmButtons[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    // Verify API called and modal closed
    expect(requestApiSpy.approve$).toHaveBeenCalledWith('req-1');
    expect(configApiSpy.list$).toHaveBeenCalledTimes(2); // once on load, once on approve refresh
  });

  it('shows rejection dialog and rejects with reason when Reject is clicked as Admin', async () => {
    const rejectedRequest: ConfigurationRequest = {
      ...mockRequests[0],
      status: 'rejected',
      reviewedBy: 'admin@buzzer.dev',
      rejectionReason: 'Testing rejection reason',
    };
    requestApiSpy.reject$.mockReturnValue(of(rejectedRequest));

    // Open Modal
    const reviewBtn = element.querySelector('.requests-table__actions button') as HTMLButtonElement;
    reviewBtn.click();
    fixture.detectChanges();

    const rejectBtn = element.querySelector('.modal__actions button.admin-page__btn--danger') as HTMLButtonElement;
    expect(rejectBtn).not.toBeNull();
    rejectBtn.click();
    fixture.detectChanges();

    // Rejection reason dialog should show up
    const rejectModal = element.querySelector('.modal--small');
    expect(rejectModal).not.toBeNull();
    expect(rejectModal?.textContent).toContain('Please provide a reason for rejecting the request');

    // Type a reason
    const textarea = rejectModal?.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Testing rejection reason';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    // Click reject confirm to open confirmation dialog
    const rejectSubmitBtn = rejectModal?.querySelector('.modal__actions button.admin-page__btn--danger') as HTMLButtonElement;
    rejectSubmitBtn.click();
    fixture.detectChanges();

    // Confirm dialog should be visible
    expect(element.querySelector('app-confirm-dialog')).not.toBeNull();
    expect(requestApiSpy.reject$).not.toHaveBeenCalled();

    // Test Cancel
    let confirmButtons = element.querySelectorAll('app-confirm-dialog .confirm__btn');
    (confirmButtons[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('app-confirm-dialog')).toBeNull();

    // Click submit rejection again
    const reQueriedRejectModal = element.querySelector('.modal--small');
    const reQueriedRejectSubmitBtn = reQueriedRejectModal?.querySelector('.modal__actions button.admin-page__btn--danger') as HTMLButtonElement;
    reQueriedRejectSubmitBtn.click();
    fixture.detectChanges();

    // Test Confirm
    confirmButtons = element.querySelectorAll('app-confirm-dialog .confirm__btn');
    (confirmButtons[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    // Verify API called with reason and modal closed
    expect(requestApiSpy.reject$).toHaveBeenCalledWith('req-1', 'Testing rejection reason');
    expect(element.querySelector('.modal')).toBeNull(); // details modal closed
    expect(element.querySelector('.modal--small')).toBeNull(); // reject modal closed
  });

  it('hides Approve/Reject buttons if the user is not an Admin', async () => {
    // Switch role to organisation
    isAdminSignal.set(false);
    fixture.detectChanges();

    // Open Modal
    const reviewBtn = element.querySelector('.requests-table__actions button') as HTMLButtonElement;
    reviewBtn.click();
    fixture.detectChanges();

    // Buttons should not be displayed in modal
    const approveBtn = element.querySelector('.modal__actions button.admin-page__btn--primary');
    const rejectBtn = element.querySelector('.modal__actions button.admin-page__btn--danger');
    expect(approveBtn).toBeNull();
    expect(rejectBtn).toBeNull();
  });

  it('allows canceling rejection and returning to details modal using back button', async () => {
    // Open Modal
    const reviewBtn = element.querySelector('.requests-table__actions button') as HTMLButtonElement;
    reviewBtn.click();
    fixture.detectChanges();

    const rejectBtn = element.querySelector('.modal__actions button.admin-page__btn--danger') as HTMLButtonElement;
    rejectBtn.click();
    fixture.detectChanges();

    // Rejection reason dialog should show up
    expect(element.querySelector('.modal--small')).not.toBeNull();
    // Review details modal should be hidden
    expect(element.querySelector('.modal:not(.modal--small)')).toBeNull();

    // Click back button in rejection modal
    const backBtn = element.querySelector('.modal__back') as HTMLButtonElement;
    expect(backBtn).not.toBeNull();
    backBtn.click();
    fixture.detectChanges();

    // Rejection reason dialog should be hidden
    expect(element.querySelector('.modal--small')).toBeNull();
    // Review details modal should be visible again
    expect(element.querySelector('.modal')).not.toBeNull();
  });
});
