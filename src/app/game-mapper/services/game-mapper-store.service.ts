import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';

import { LoggerService } from '../../common/services/logger.service';
import { Clip, CreateClipInput } from '../models/clip.model';
import { EventAction, EventOutcome } from '../models/enums';
import { Game } from '../models/game.model';
import {
  CreateEventInput,
  MappedEvent,
  UpdateEventInput,
} from '../models/mapped-event.model';
import { Lineups } from '../models/team.model';
import {
  ActivityEntry,
  ClipEntry,
  GameRecord,
  GameStatus,
} from '../models/workspace.view-models';
import { GameMapperApi } from './game-mapper-api.service';

interface GameWorkspaceData {
  readonly activity: readonly ActivityEntry[];
  readonly clips: readonly ClipEntry[];
}

// Facade over GameMapperApi for the workspace page. It owns the translation from
// the live API contract (Game / MappedEvent / Clip) into the display view models
// the layout binds to, so the page stays in the layout lane and the unstable
// backend ids never have to be hardcoded in a component. The demo game is
// resolved by its stable slug, not its id (the ephemeral /tmp SQLite reseeds on
// cold start and regenerates every id).
@Injectable({ providedIn: 'root' })
export class GameMapperStore {
  static readonly DEFAULT_GAME_SLUG = 'fc-palm-city-vs-riverside-rovers';

  private readonly api = inject(GameMapperApi);
  private readonly logger = inject(LoggerService);

  // Pull a generous page so the seeded demo game is always included regardless of
  // how many arenas/games exist alongside it.
  loadGames$(): Observable<readonly GameRecord[]> {
    return this.api.listGames$({ page: 1, pageSize: 100, sort: 'scheduledAt:desc' }).pipe(
      map((paginated) => paginated.data.map((game) => this.toGameRecord(game))),
      catchError((error) => {
        this.logger.error('Failed to load games for the mapper workspace.', error);
        return of([] as readonly GameRecord[]);
      }),
    );
  }

  // Events and clips for one game. Each leg fails soft to an empty list so a 401
  // or a missing collection on one does not blank out the other.
  loadWorkspace$(gameId: string): Observable<GameWorkspaceData> {
    return forkJoin({
      events: this.api.listEvents$(gameId).pipe(catchError(() => of([] as readonly MappedEvent[]))),
      clips: this.api.listClips$(gameId).pipe(catchError(() => of([] as readonly Clip[]))),
    }).pipe(
      map(({ events, clips }) => ({
        activity: events.map((event) => this.toActivityEntry(event)),
        clips: clips.map((clip) => this.toClipEntry(clip)),
      })),
      catchError((error) => {
        this.logger.error('Failed to load the game workspace.', error);
        return of<GameWorkspaceData>({ activity: [], clips: [] });
      }),
    );
  }

  // The home/away teams and their players for one game. The quick-add form binds
  // its team and player pickers to this so a mapped event carries the real
  // teamId/playerId the contract requires, instead of free-text names.
  loadLineups$(gameId: string): Observable<Lineups | null> {
    return this.api.getLineups$(gameId).pipe(
      catchError((error) => {
        this.logger.error('Failed to load lineups for the game.', error);
        return of(null);
      }),
    );
  }

  // Writes go straight through to the API and the saved record (with its real id
  // and server-stamped mappedBy*/clippedBy*) is projected back into the view model
  // the layout already renders, so the page can prepend it without a full reload.
  createEvent$(gameId: string, input: CreateEventInput): Observable<ActivityEntry> {
    return this.api.createEvent$(gameId, input).pipe(map((event) => this.toActivityEntry(event)));
  }

  updateEvent$(eventId: string, patch: UpdateEventInput): Observable<ActivityEntry> {
    return this.api.updateEvent$(eventId, patch).pipe(map((event) => this.toActivityEntry(event)));
  }

  removeEvent$(eventId: string): Observable<void> {
    return this.api.removeEvent$(eventId);
  }

  createClip$(gameId: string, input: CreateClipInput): Observable<ClipEntry> {
    return this.api.createClip$(gameId, input).pipe(map((clip) => this.toClipEntry(clip)));
  }

  removeClip$(clipId: string): Observable<void> {
    return this.api.removeClip$(clipId);
  }

  exportEvents$(gameId: string): Observable<Blob> {
    return this.api.exportEvents$(gameId);
  }

  private toGameRecord(game: Game): GameRecord {
    // Some seed titles bake the competition in ("Home VS Away - Competition"), but
    // the layout appends competition separately. Strip a trailing " - <competition>"
    // before splitting team names so the label isn't doubled and the away team name
    // isn't polluted with the competition.
    let title = game.title;
    const suffix = game.competition ? ` - ${game.competition}` : '';
    if (suffix && title.endsWith(suffix)) {
      title = title.slice(0, -suffix.length);
    }
    const [homeTeam, awayTeam] = title.split(/\s+vs\.?\s+/i);
    const venue = [game.venueName, game.venueLocation].filter((part) => !!part).join(', ');

    return {
      id: game.id,
      slug: game.slug,
      homeTeam: homeTeam?.trim() || game.title,
      awayTeam: awayTeam?.trim() || '',
      league: game.competition ?? '',
      venue,
      kickoffAt: game.scheduledAt,
      durationMinutes: game.durationSec ? Math.round(game.durationSec / 60) : 0,
      status: this.toGameStatus(game.status),
      coverImageUrl: game.coverImageUrl ?? `https://picsum.photos/seed/${game.slug}/320/180`,
      videoUrl: game.videoUrl,
    };
  }

  private toActivityEntry(event: MappedEvent): ActivityEntry {
    return {
      id: event.id,
      minute: formatClock(event.videoTimestampSec),
      team: event.teamName,
      player: event.playerDisplayName,
      action: ACTION_LABELS[event.action] ?? event.action,
      outcome: OUTCOME_LABELS[event.outcome] ?? event.outcome,
      zone: toUiZone(event.zone),
      mappedBy: event.mappedByName,
    };
  }

  private toClipEntry(clip: Clip): ClipEntry {
    return {
      id: clip.id,
      title: clip.title,
      range: `${formatClock(clip.startSec)} - ${formatClock(clip.endSec)}`,
      duration: formatClock(Math.max(0, clip.endSec - clip.startSec)),
      thumbnailUrl: `https://picsum.photos/seed/${clip.id}/240/136`,
      clippedBy: clip.clippedByName,
      comment: clip.comment,
    };
  }

  // The backend has three statuses; the layout palette has five. Map onto the
  // three the layout already styles and leave 'mapped'/'review' for any future
  // backend states.
  private toGameStatus(status: Game['status']): GameStatus {
    switch (status) {
      case 'in_queue':
        return 'ready';
      case 'in_progress':
        return 'live';
      case 'done':
        return 'archived';
      default:
        return 'ready';
    }
  }
}

// Enum -> layout label maps. The layout's filter and tone logic compare against
// these exact label strings (e.g. action 'Pass', outcome 'On target'), so the
// projection has to match the option labels declared in the page.
const ACTION_LABELS: Record<EventAction, string> = {
  pass: 'Pass',
  shot: 'Shot',
  cross: 'Cross',
  dribble: 'Dribble',
  tackle: 'Tackle',
  interception: 'Interception',
  clearance: 'Clearance',
  foul: 'Foul',
  other: 'Others',
};

const OUTCOME_LABELS: Record<EventOutcome, string> = {
  complete: 'Complete',
  incomplete: 'Incomplete',
  on_target: 'On target',
  off_target: 'Off target',
  won: 'Won',
  lost: 'Lost',
};

function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function toUiZone(zone: string): string {
  const normalized = zone.trim().toUpperCase();
  if (/^(L|LC|C|RC|R)([1-8])$/.test(normalized) || normalized === 'LM' || normalized === 'CM' || normalized === 'RM') {
    return normalized;
  }

  const midfield: Record<string, string> = {
    A4: 'LM',
    C4: 'CM',
    E4: 'RM',
  };

  if (midfield[normalized]) {
    return midfield[normalized];
  }

  const match = /^([A-E])([1-8])$/.exec(normalized);
  if (!match) {
    return normalized;
  }

  const columns: Record<string, string> = {
    A: 'L',
    B: 'LC',
    C: 'C',
    D: 'RC',
    E: 'R',
  };

  const column = columns[match[1] ?? ''];
  return column ? `${column}${match[2]}` : normalized;
}
