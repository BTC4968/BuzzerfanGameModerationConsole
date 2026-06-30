import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';
import { TranslatePipe } from './translate.pipe';
import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';

describe('Localisation i18n System', () => {
  let service: I18nService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        I18nService,
      ],
    });
    service = TestBed.inject(I18nService);
    http = TestBed.inject(HttpTestingController);

    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('buzzer.i18n.lang');
    }
  });

  afterEach(() => {
    http.verify();
  });

  it('should initialize and load default languages and English strings', async () => {
    const initPromise = service.init();

    // Expect list of languages
    const langReq = http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n`);
    expect(langReq.request.method).toBe('GET');
    langReq.flush({ languages: ['en', 'de'] });

    await Promise.resolve();

    // Expect English bundle
    const enReq = http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n/en`);
    expect(enReq.request.method).toBe('GET');
    enReq.flush({
      lang: 'en',
      strings: {
        'common.save': 'Save',
        'common.cancel': 'Cancel',
      },
    });

    await initPromise;

    expect(service.supportedLangs()).toEqual(['en', 'de']);
    expect(service.currentLang()).toBe('en');
    expect(service.translate('common.save')).toBe('Save');
  });

  it('should fallback to en when translating a missing key in a custom language', async () => {
    const initPromise = service.init();
    
    http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n`).flush({ languages: ['en', 'de'] });
    await Promise.resolve();

    http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n/en`).flush({
      lang: 'en',
      strings: {
        'common.save': 'Save',
        'common.cancel': 'Cancel',
      },
    });

    await initPromise;

    // Switch to 'de'
    const setPromise = service.setLanguage('de');
    const deReq = http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n/de`);
    deReq.flush({
      lang: 'de',
      strings: {
        'common.save': 'Speichern',
      },
    });

    await setPromise;

    expect(service.currentLang()).toBe('de');
    expect(service.translate('common.save')).toBe('Speichern');
    // common.cancel is not in the de backend bundle but is covered by the local
    // German fallback, so it shows German rather than English.
    expect(service.translate('common.cancel')).toBe('Abbrechen');
    // A key in neither the backend bundle nor the local de fallback falls back to en.
    expect(service.translate('publishing.connectAccount')).toBe('Connect');
    expect(service.translate('common.missing')).toBe('common.missing');
  });

  it('should translate keys correctly via TranslatePipe', async () => {
    const initPromise = service.init();
    
    http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n`).flush({ languages: ['en', 'de'] });
    await Promise.resolve();

    http.expectOne(`${SYSTEM_CONFIG_API_BASE_URL}/api/i18n/en`).flush({
      lang: 'en',
      strings: {
        'common.save': 'Save',
      },
    });

    await initPromise;

    TestBed.runInInjectionContext(() => {
      const pipe = new TranslatePipe();
      expect(pipe.transform('common.save')).toBe('Save');
      expect(pipe.transform('unknown.key')).toBe('unknown.key');
    });
  });
});

