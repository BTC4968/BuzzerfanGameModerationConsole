import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { TranslatePipe } from '../shared/i18n/translate.pipe';

@Component({
  selector: 'app-tournament-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  templateUrl: './tournament-shell.component.html',
  styleUrl: './tournament-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TournamentShellComponent {
  protected readonly tabs = [
    { label: 'tournament.tabs.create', path: '/tournaments/create', icon: 'add_circle' },
    { label: 'tournament.tabs.schedule', path: '/tournaments/schedule', icon: 'calendar_month' },
    { label: 'tournament.tabs.groups', path: '/tournaments/groups', icon: 'table_chart' },
    { label: 'tournament.tabs.knockout', path: '/tournaments/knockout', icon: 'schema' },
    { label: 'tournament.tabs.results', path: '/tournaments/results', icon: 'edit_note' },
    { label: 'tournament.tabs.leaders', path: '/tournaments/leaders', icon: 'leaderboard' },
  ] as const;
}
