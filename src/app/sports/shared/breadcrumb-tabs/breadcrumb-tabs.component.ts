import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

export interface BreadcrumbCrumb {
  readonly label: string;
  /** Absolute route the crumb navigates to when clicked. Null = current level (no link). */
  readonly link: string | null;
}

@Component({
  selector: 'app-breadcrumb-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './breadcrumb-tabs.component.html',
  styleUrl: './breadcrumb-tabs.component.scss',
})
export class BreadcrumbTabsComponent {
  readonly crumbs = input.required<readonly BreadcrumbCrumb[]>();
}
