import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Output,
  ViewChild,
  input,
} from '@angular/core';

import { TranslatePipe } from '../../../../shared/i18n/translate.pipe';

export interface PreviewTournamentStanding {
  readonly clubId?: string;
  readonly teamId?: string;
  readonly name?: string;
  readonly code?: string;
  readonly played: number;
  readonly won: number;
  readonly drawn: number;
  readonly lost: number;
  readonly goalDifference: number;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
  readonly points: number;
}

export interface PreviewTournamentGroup {
  readonly name: string;
  readonly subtitle?: string;
  readonly standings: readonly PreviewTournamentStanding[];
}

export interface PreviewBracketMatch {
  readonly id?: string;
  readonly round: string | number;
  readonly stage?: string;
  readonly label?: string;
  readonly homeClubId?: string | null;
  readonly awayClubId?: string | null;
  readonly homeScore?: number | null;
  readonly awayScore?: number | null;
  readonly winnerClubId?: string | null;
  readonly isBye?: boolean;
  readonly homeTeamId?: string | null;
  readonly awayTeamId?: string | null;
  readonly homeTeamName?: string | null;
  readonly awayTeamName?: string | null;
  readonly winnerTeamId?: string | null;
  readonly status?: string;
}

export interface PreviewData {
  eventName: string;
  date: string;
  time: string;
  team1: { name: string };
  team2: { name: string };
  bodyText: string;
  background: string;
  leagueLogo: string;
  team1Logo: string;
  team2Logo: string;
  headerLeft: string;
  headerRight: string;
  divisionLogo: string;
  divisionName: string;
  sponsorLogo: string;
  qrCodeLogo: string;
  text1: string;
  appCoverLogo: string;
  leagueName: string;
  timezone: string;
  type?: 'single' | 'tournament';
  tournamentName?: string;
  tournamentLayout?: 'overview' | 'standings' | 'bracket';
  tournamentFormat?: 'group_knockout' | 'knockout';
  tournamentClubs?: readonly { id: string; name: string; logo: string }[];
  tournamentGroups?: readonly PreviewTournamentGroup[];
  tournamentMatches?: readonly PreviewBracketMatch[];
}

@Component({
  selector: 'app-preview-card',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './preview-card.component.html',
  styleUrl: './preview-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PreviewCardComponent {
  aspectRatio = input.required<string>(); // e.g. '9:16', '1:1', '16:9'
  label = input.required<string>();
  data = input.required<PreviewData>();
  isSelected = input<boolean>(false);

  @Output() cardSelected = new EventEmitter<void>();
  @Output() expandClicked = new EventEmitter<void>();

  @ViewChild('canvas') canvasElement!: ElementRef<HTMLElement>;
  @ViewChild('canvasWrapper') canvasWrapper!: ElementRef<HTMLElement>;

  get ratioClass(): string {
    return 'ratio-' + this.aspectRatio().replace(':', '-');
  }

  initials(name: string): string {
    const trimmed = (name ?? '').trim();
    if (trimmed.length === 0) {
      return '?';
    }
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  formatTimezone(tz: string): string {
    if (!tz) return '';
    const index = tz.indexOf('(');
    if (index !== -1) {
      return tz.substring(0, index).trim();
    }
    return tz.trim();
  }
}
