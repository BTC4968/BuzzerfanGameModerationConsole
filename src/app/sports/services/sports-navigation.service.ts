import { Injectable, signal } from '@angular/core';

import { BreadcrumbCrumb } from '../shared/breadcrumb-tabs/breadcrumb-tabs.component';

@Injectable({ providedIn: 'root' })
export class SportsNavigationService {
  readonly breadcrumbs = signal<readonly BreadcrumbCrumb[] | null>(null);

  clearBreadcrumbs(): void {
    this.breadcrumbs.set(null);
  }

  setBreadcrumbs(crumbs: readonly BreadcrumbCrumb[] | null): void {
    this.breadcrumbs.set(crumbs);
  }
}
