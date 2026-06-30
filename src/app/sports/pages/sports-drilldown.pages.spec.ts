import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { BodyDetailPage } from './body-detail/body-detail.page';
import { OrganisationDetailPage } from './organisation-detail/organisation-detail.page';
import { ParticipantDetailPage } from './participant-detail/participant-detail.page';
import { SportsListPage } from './sports-list/sports-list.page';
import { SportDetailPage } from './sport-detail/sport-detail.page';
import { SportsApi } from '../services/sports-api.service';

describe('Sports drill-down integration', () => {
  let harness: RouterTestingHarness;
  let api: SportsApi;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'sports',
            loadComponent: () => import('../sports-layout.component').then((m) => m.SportsLayoutComponent),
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

  it('walks from UEFA to EPL to Chelsea and shows the member roster', async () => {
    await harness.navigateByUrl('/sports/sport-football/body-uefa');

    const bodyPage = harness.routeNativeElement as HTMLElement;
    expect(bodyPage.textContent).toContain('UEFA');
    expect(bodyPage.querySelectorAll('.body-detail__row--link').length).toBeGreaterThan(0);

    const eplRow = Array.from(bodyPage.querySelectorAll<HTMLAnchorElement>('a.body-detail__row--link')).find(
      (row) => row.textContent?.includes('English Premier League'),
    );
    expect(eplRow).toBeDefined();

    eplRow!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const orgPage = harness.routeNativeElement as HTMLElement;
    expect(orgPage.textContent).toContain('English Premier League');
    expect(orgPage.textContent).toContain('Participants');
    expect(orgPage.querySelectorAll('.org-detail__row--link').length).toBeGreaterThan(0);

    const chelseaRow = Array.from(orgPage.querySelectorAll<HTMLAnchorElement>('a.org-detail__row--link')).find(
      (row) => row.textContent?.includes('Chelsea FC'),
    );
    expect(chelseaRow).toBeDefined();

    chelseaRow!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const participantPage = harness.routeNativeElement as HTMLElement;
    expect(participantPage.textContent).toContain('Chelsea FC');
    expect(participantPage.textContent).toContain('Members');
    expect(participantPage.querySelectorAll('.member-card').length).toBeGreaterThan(0);
    expect(participantPage.textContent).toContain('Active');
    expect(participantPage.textContent).toContain('Inactive');
  });
});
