import { Component, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AddEntityDialogComponent } from '../../shared/add-entity-dialog/add-entity-dialog.component';
import { SportsListPage } from '../sports-list/sports-list.page';
import { BodyDetailPage } from '../body-detail/body-detail.page';
import { SportDetailPage } from './sport-detail.page';
import { SportsApi } from '../../services/sports-api.service';

interface AddBodyDialogHarness {
  readonly name: WritableSignal<string>;
  readonly handle: WritableSignal<string>;
}

@Component({
  standalone: true,
  host: { 'data-stub': 'organisation-detail' },
  template: '<p>Organisation detail</p>',
})
class OrganisationDetailStubComponent {}

@Component({
  standalone: true,
  host: { 'data-stub': 'participant-detail' },
  template: '<p>Participant detail</p>',
})
class ParticipantDetailStubComponent {}

describe('SportDetailPage integration', () => {
  let harness: RouterTestingHarness;
  let api: SportsApi;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'sports',
            loadComponent: () => import('../../sports-layout.component').then((m) => m.SportsLayoutComponent),
            children: [
              { path: '', pathMatch: 'full', component: SportsListPage },
              { path: ':sportId', component: SportDetailPage },
              { path: ':sportId/:bodyId', component: BodyDetailPage },
              { path: ':sportId/:bodyId/:orgId', component: OrganisationDetailStubComponent },
              {
                path: ':sportId/:bodyId/:orgId/:participantId',
                component: ParticipantDetailStubComponent,
              },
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
    await harness.navigateByUrl('/sports/sport-football');
    return harness.fixture.nativeElement as HTMLElement;
  }

  it('renders football and navigates into the UEFA body page', async () => {
    const page = await openPage();

    expect(page.querySelector('h2.entity-header__title')?.textContent).toContain('Football');
    expect(page.querySelector('.breadcrumbs')?.textContent).toContain('Sport');
    expect(page.querySelector('.breadcrumbs')?.textContent).toContain('Football');

    const uefaRow = Array.from(page.querySelectorAll<HTMLAnchorElement>('a.sport-detail__row--link')).find(
      (row) => row.textContent?.includes('UEFA'),
    );
    expect(uefaRow).toBeDefined();

    uefaRow!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('UEFA');
    expect(harness.routeNativeElement?.textContent).toContain('Organisations');
  });

  it('adds a governing body through the dialog', async () => {
    const page = await openPage();
    const before = page.querySelectorAll('.sport-detail__row--link').length;

    const addButton = Array.from(page.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Add Governing Body'),
    );
    expect(addButton).toBeDefined();

    addButton!.click();
    harness.detectChanges();

    const dialog = page.querySelector('app-add-entity-dialog');
    expect(dialog).not.toBeNull();

    const dialogComponent = harness.fixture.debugElement.query(By.directive(AddEntityDialogComponent));
    expect(dialogComponent).not.toBeNull();

    const dialogHarness = dialogComponent!.componentInstance as AddBodyDialogHarness;
    dialogHarness.name.set('Test Federation');
    dialogHarness.handle.set('@test_fed');
    harness.detectChanges();

    const submitButton = dialog!.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submitButton?.disabled).toBe(false);

    submitButton!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(page.querySelectorAll('.sport-detail__row--link').length).toBe(before + 1);
    expect(page.textContent).toContain('Test Federation');
  });
});
