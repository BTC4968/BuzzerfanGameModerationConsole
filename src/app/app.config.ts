import { APP_INITIALIZER, ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { firstValueFrom } from 'rxjs';

import { authInterceptor } from './auth/auth.interceptor';
import { FeatureAccessService } from './auth/feature-access.service';
import { routes } from './app.routes';
import { I18nService } from './shared/i18n/i18n.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    {
      provide: APP_INITIALIZER,
      useFactory: (i18n: I18nService) => () => i18n.init(),
      deps: [I18nService],
      multi: true,
    },
    {
      // Load the role->feature map before routing so guards/sidebar resolve against
      // the live config on a restored session. Never rejects (defaults stand in).
      provide: APP_INITIALIZER,
      useFactory: (featureAccess: FeatureAccessService) => () =>
        firstValueFrom(featureAccess.load$()),
      deps: [FeatureAccessService],
      multi: true,
    },
  ],
};
