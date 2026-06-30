import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { FeatureAccessService } from '../../auth/feature-access.service';

@Component({
  selector: 'app-home-redirect',
  standalone: true,
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeRedirectComponent implements OnInit {
  private readonly featureAccess = inject(FeatureAccessService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    void firstValueFrom(this.featureAccess.loadIfNeeded$())
      .then(() => this.router.navigateByUrl(this.featureAccess.getLandingPath(), { replaceUrl: true }))
      .catch((error) => {
        console.error('HomeRedirect navigation failed:', error);
      });
  }
}
