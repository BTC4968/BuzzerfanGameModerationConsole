import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { SYSTEM_CONFIG_API_BASE_URL } from '../system-config/config/api.config';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

const API = `${SYSTEM_CONFIG_API_BASE_URL}/api`;
const TOKEN_STORAGE_KEY = 'buzzer.console.auth.token';
const USER_STORAGE_KEY = 'buzzer.console.auth.user';

describe('authInterceptor', () => {
  let auth: AuthService;
  let client: HttpClient;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-token');
    window.localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        id: 'user-1',
        email: 'user@buzzer.dev',
        displayName: 'Console User',
        role: 'organisation',
      }),
    );

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        AuthService,
      ],
    });

    auth = TestBed.inject(AuthService);
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => http.verify());

  it('clears the stored session and redirects to login on a 401 response', async () => {
    const promise = firstValueFrom(client.get(`${API}/games`));

    const req = http.expectOne(`${API}/games`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer expired-token');
    req.flush({ error: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    await expect(promise).rejects.toMatchObject({ status: 401 });
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.currentUser()).toBeNull();
    expect(auth.getToken()).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
