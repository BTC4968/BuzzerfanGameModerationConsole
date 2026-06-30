import { Component, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AddEntityDialogComponent } from '../../shared/add-entity-dialog/add-entity-dialog.component';
import { SportsApi } from '../../services/sports-api.service';
import { SportsListPage } from './sports-list.page';

interface AddSportDialogHarness {
  readonly name: WritableSignal<string>;
  readonly emoji: WritableSignal<string>;
}

@Component({
  standalone: true,
  template: '<p>Sport detail</p>',
})
class SportDetailStubComponent {}

describe('SportsListPage integration', () => {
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
              { path: '', component: SportsListPage },
              { path: ':sportId', component: SportDetailStubComponent },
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
    await harness.navigateByUrl('/sports');
    return harness.fixture.nativeElement as HTMLElement;
  }

  it('renders the seeded dashboard and filters rows', async () => {
    const page = await openPage();

    expect(page.querySelector('h1')?.textContent).toContain('Sport Management');
    expect(page.querySelectorAll('.sports-page__row--link').length).toBeGreaterThan(1);

    const search = page.querySelector<HTMLInputElement>('.sports-shell__search');
    expect(search).not.toBeNull();

    search!.value = 'Volleyball';
    search!.dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();

    const rows = page.querySelectorAll('.sports-page__row--link');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('Volleyball');
  });

  it('adds a sport through the dialog', async () => {
    const page = await openPage();
    const before = page.querySelectorAll('.sports-page__row--link').length;

    page.querySelector<HTMLButtonElement>('button.sports-shell__add')!.click();
    harness.detectChanges();

    const dialog = page.querySelector('app-add-entity-dialog');
    expect(dialog).not.toBeNull();

    const submitButton = dialog!.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submitButton).not.toBeNull();

    const dialogComponent = harness.fixture.debugElement.query(By.directive(AddEntityDialogComponent));
    expect(dialogComponent).not.toBeNull();
    const dialogHarness = dialogComponent!.componentInstance as AddSportDialogHarness;
    dialogHarness.name.set('Handball');
    dialogHarness.emoji.set('🤾');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(submitButton!.disabled).toBe(false);
    submitButton!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const rows = page.querySelectorAll('.sports-page__row--link');
    expect(rows.length).toBe(before + 1);
    expect(page.textContent).toContain('Handball');
  });

  it('deletes a sport after confirmation', async () => {
    const page = await openPage();
    const before = page.querySelectorAll('.sports-page__row--link').length;

    page.querySelector<HTMLButtonElement>('button[aria-label="Delete Basketball"]')!.click();
    harness.detectChanges();

    const confirmDialog = page.querySelector('app-confirm-dialog');
    expect(confirmDialog).not.toBeNull();
    expect(confirmDialog!.textContent).toContain('Delete Basketball?');

    confirmDialog!.querySelector<HTMLButtonElement>('button.confirm__btn--danger')!.click();
    harness.detectChanges();

    expect(page.querySelectorAll('.sports-page__row--link').length).toBe(before - 1);
    expect(page.textContent).not.toContain('Basketball');
  });

  it('navigates to a sport detail route when a row is clicked', async () => {
    const page = await openPage();

    page.querySelector<HTMLAnchorElement>('a.sports-page__row--link')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Sport detail');
  });
});
