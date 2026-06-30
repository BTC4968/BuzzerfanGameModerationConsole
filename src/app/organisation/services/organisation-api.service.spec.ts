import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ORGANISATION_API_BASE_URL } from '../config/api.config';
import { Organisation } from '../models/organisation.model';
import { OrganisationApi } from './organisation-api.service';

const API = `${ORGANISATION_API_BASE_URL}/api`;

describe('OrganisationApi', () => {
  let api: OrganisationApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), OrganisationApi],
    });
    api = TestBed.inject(OrganisationApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches the single organisation', async () => {
    const promise = firstValueFrom(api.getOrganisation$());
    const req = http.expectOne(`${API}/organisation`);
    expect(req.request.method).toBe('GET');
    req.flush({});
    await promise;
  });

  it('lists squad with the sort query param', async () => {
    const promise = firstValueFrom(api.listSquad$('org-1', 'age:desc'));
    const req = http.expectOne((r) => r.url === `${API}/organisations/org-1/squad`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('sort')).toBe('age:desc');
    req.flush([]);
    await promise;
  });

  it('omits sort when not provided', async () => {
    const promise = firstValueFrom(api.listSquad$('org-1'));
    const req = http.expectOne((r) => r.url === `${API}/organisations/org-1/squad`);
    expect(req.request.params.has('sort')).toBe(false);
    req.flush([]);
    await promise;
  });

  it('adds a squad member under the org and updates one on the flat /squad path', async () => {
    const createPromise = firstValueFrom(
      api.addSquadMember$('org-1', { userId: 'u1', position: 'Striker' }),
    );
    const createReq = http.expectOne(`${API}/organisations/org-1/squad`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({ userId: 'u1', position: 'Striker' });
    createReq.flush({});
    await createPromise;

    const patchPromise = firstValueFrom(api.updateSquadMember$('sq-1', { position: 'Winger' }));
    const patchReq = http.expectOne(`${API}/squad/sq-1`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});
    await patchPromise;
  });

  it('gets and patches an athlete profile by userId', async () => {
    const getPromise = firstValueFrom(api.getAthlete$('u1'));
    const getReq = http.expectOne(`${API}/athletes/u1`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({});
    await getPromise;

    const patchPromise = firstValueFrom(api.updateAthlete$('u1', { caps: 138 }));
    const patchReq = http.expectOne(`${API}/athletes/u1`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});
    await patchPromise;
  });

  it('lists staff and deletes one on the flat /staff path', async () => {
    const listPromise = firstValueFrom(api.listStaff$('org-1'));
    const listReq = http.expectOne(`${API}/organisations/org-1/staff`);
    expect(listReq.request.method).toBe('GET');
    listReq.flush([]);
    await listPromise;

    const removePromise = firstValueFrom(api.removeStaff$('st-1'));
    const removeReq = http.expectOne(`${API}/staff/st-1`);
    expect(removeReq.request.method).toBe('DELETE');
    removeReq.flush(null);
    await removePromise;
  });

  it('lists arenas as a bare array under the org', async () => {
    const promise = firstValueFrom(api.listArenas$('org-1'));
    const req = http.expectOne(`${API}/organisations/org-1/arenas`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
    await promise;
  });

  it('clears the organisation cache on clearCache()', async () => {
    const promise1 = firstValueFrom(api.getOrganisation$());
    const req1 = http.expectOne(`${API}/organisation`);
    req1.flush({ name: 'Club A' });
    const org1 = await promise1;
    expect(org1).toEqual({ name: 'Club A' } as unknown as Organisation);

    // Calling it again should return cached result without a new request
    const promise2 = firstValueFrom(api.getOrganisation$());
    http.expectNone(`${API}/organisation`);
    const org2 = await promise2;
    expect(org2).toEqual({ name: 'Club A' } as unknown as Organisation);

    // Clear cache
    api.clearCache();

    // Calling it after clear should make a new HTTP request
    const promise3 = firstValueFrom(api.getOrganisation$());
    const req3 = http.expectOne(`${API}/organisation`);
    req3.flush({ name: 'Club B' });
    const org3 = await promise3;
    expect(org3).toEqual({ name: 'Club B' } as unknown as Organisation);
  });
});
