import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';

import { AddEntityDialogComponent, AddEntityPayload } from './shared/add-entity-dialog/add-entity-dialog.component';
import { ConfirmDialogComponent, ConfirmDialogData } from './shared/confirm-dialog/confirm-dialog.component';
import { BreadcrumbTabsComponent } from './shared/breadcrumb-tabs/breadcrumb-tabs.component';
import { SportsApi } from './services/sports-api.service';
import { SportsNavigationService } from './services/sports-navigation.service';
import { SportsIconComponent } from './shared/sports-icon/sports-icon.component';
import { TranslatePipe } from '../shared/i18n/translate.pipe';

@Component({
  selector: 'app-sports-layout',
  standalone: true,
  imports: [FormsModule, RouterOutlet, AddEntityDialogComponent, ConfirmDialogComponent, BreadcrumbTabsComponent, SportsIconComponent, TranslatePipe],
  templateUrl: './sports-layout.component.html',
  styleUrl: './sports-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SportsLayoutComponent {
  protected readonly api = inject(SportsApi);
  protected readonly nav = inject(SportsNavigationService);
  protected readonly breadcrumbs = this.nav.breadcrumbs;
  protected readonly dialogOpen = signal(false);
  protected readonly pendingReset = signal<ConfirmDialogData | null>(null);

  protected onAdd(payload: AddEntityPayload): void {
    if (payload.kind !== 'sport') return;
    this.api.addSport({ name: payload.name, emoji: payload.emoji, color: payload.color });
    this.dialogOpen.set(false);
  }

  protected onResetSeed(): void {
    this.pendingReset.set({
      title: 'Reset everything to the seeded data?',
      body:
        'This wipes every sport, governing body, organisation, participant ' +
        'and member you have added or edited in this browser. The seeded tree ' +
        '(Football -> UEFA -> EPL -> Chelsea + 12 stub sports) comes back.',
      confirmLabel: 'Reset to seed',
      danger: true,
    });
  }

  protected confirmReset(): void {
    this.api.resetToSeed();
    this.pendingReset.set(null);
  }
}
