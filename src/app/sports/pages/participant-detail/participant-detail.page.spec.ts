import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { WritableSignal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AddEntityDialogComponent } from '../../shared/add-entity-dialog/add-entity-dialog.component';
import { BodyDetailPage } from '../body-detail/body-detail.page';
import { OrganisationDetailPage } from '../organisation-detail/organisation-detail.page';
import { SportDetailPage } from '../sport-detail/sport-detail.page';
import { SportsListPage } from '../sports-list/sports-list.page';
import { ParticipantDetailPage } from './participant-detail.page';
import { SportsApi } from '../../services/sports-api.service';

interface EditMemberDialogHarness {
  readonly name: WritableSignal<string>;
  readonly memberNumber: WritableSignal<number | null>;
  readonly role: WritableSignal<string>;
}

describe('ParticipantDetailPage integration', () => {
  let harness: RouterTestingHarness;
  let api: SportsApi;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'sports',
            children: [
              { path: '', pathMatch: 'full', component: SportsListPage },
              { path: ':sportId', component: SportDetailPage },
              { path: ':sportId/:bodyId', component: BodyDetailPage },
              { path: ':sportId/:bodyId/:orgId', component: OrganisationDetailPage },
              { path: ':sportId/:bodyId/:orgId/:participantId', component: ParticipantDetailPage },
            ],
          },
        ]),
      ],
    });

    api = TestBed.inject(SportsApi);
    api.resetToSeed();
    harness = await RouterTestingHarness.create();
  });

  async function openPage(): Promise<HTMLElement> {
    await harness.navigateByUrl(
      '/sports/sport-football/body-uefa/organisation-epl/participant-chelsea',
      ParticipantDetailPage,
    );
    return harness.routeNativeElement as HTMLElement;
  }

  it('shows the Chelsea roster and opens the edit popup for a member card', async () => {
    const page = await openPage();

    expect(page.textContent).toContain('Chelsea FC');
    expect(page.textContent).toContain('Members');

    const netoCard = Array.from(page.querySelectorAll<HTMLElement>('.member-card')).find((card) =>
      card.textContent?.includes('Pedro Neto'),
    );
    expect(netoCard).toBeDefined();

    expect(netoCard!.querySelector('.member-card__name')?.textContent).toBe('Pedro Neto');
    expect(netoCard!.querySelector('.member-card__role')?.textContent).toBe('Winger');
    expect(netoCard!.querySelector('.member-card__status-badge')?.textContent).toBe('Active');

    netoCard!.querySelector<HTMLButtonElement>('button[aria-label="Edit Pedro Neto"]')!.click();
    harness.detectChanges();

    const dialog = page.querySelector('app-add-entity-dialog');
    expect(dialog).not.toBeNull();
    expect(dialog!.textContent).toContain('Edit Member');

    const dialogComponent = harness.fixture.debugElement.query(By.directive(AddEntityDialogComponent));
    expect(dialogComponent).not.toBeNull();
    const dialogHarness = dialogComponent!.componentInstance as EditMemberDialogHarness;
    expect(dialogHarness.name()).toBe('Pedro Neto');
    expect(dialogHarness.memberNumber()).toBe(7);
    expect(dialogHarness.role()).toBe('Winger');
    dialogHarness.name.set('Pedro Neto Updated');
    dialogHarness.memberNumber.set(99);
    harness.detectChanges();

    dialog!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const updatedCard = Array.from(page.querySelectorAll<HTMLElement>('.member-card')).find((card) =>
      card.textContent?.includes('Pedro Neto Updated'),
    );
    expect(updatedCard).toBeDefined();
    expect(updatedCard!.querySelector('.member-card__name')?.textContent).toBe('Pedro Neto Updated');
    expect(updatedCard!.querySelector('.member-card__number')?.textContent).toBe('99');
  });

  it('toggles the active state on a member card', async () => {
    const page = await openPage();

    const netoCard = Array.from(page.querySelectorAll<HTMLElement>('.member-card')).find((card) =>
      card.textContent?.includes('Pedro Neto'),
    );
    expect(netoCard).toBeDefined();
    expect(netoCard!.querySelector('.member-card__status-badge')?.textContent).toBe('Active');

    netoCard!.querySelector<HTMLButtonElement>('button[aria-label="Deactivate Pedro Neto"]')!.click();
    harness.detectChanges();

    expect(netoCard!.querySelector('.member-card__status-badge')?.textContent).toBe('Inactive');
  });

  it('opens delete confirmation and removes the member card', async () => {
    const page = await openPage();
    const before = page.querySelectorAll('.member-card').length;

    const netoCard = Array.from(page.querySelectorAll<HTMLElement>('.member-card')).find((card) =>
      card.textContent?.includes('Pedro Neto'),
    );
    expect(netoCard).toBeDefined();

    netoCard!.querySelector<HTMLButtonElement>('button[aria-label="Delete Pedro Neto"]')!.click();
    harness.detectChanges();

    const confirmDialog = page.querySelector('app-confirm-dialog');
    expect(confirmDialog).not.toBeNull();
    expect(confirmDialog!.textContent).toContain('Delete Pedro Neto?');
    expect(confirmDialog!.textContent).toContain('Delete member');

    confirmDialog!.querySelector<HTMLButtonElement>('button.confirm__btn--danger')!.click();
    harness.detectChanges();

    expect(page.querySelectorAll('.member-card').length).toBe(before - 1);
    expect(Array.from(page.querySelectorAll('.member-card')).some((card) => card.textContent?.includes('Pedro Neto'))).toBe(
      false,
    );
  });
});
