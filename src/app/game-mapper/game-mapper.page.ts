import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { LoggerService } from '../common/services/logger.service';
import { AuthService } from '../auth/auth.service';
import { CreateClipInput } from './models/clip.model';
import { EventAction, EventHalf, EventIntensity, EventOutcome } from './models/enums';
import { CreateEventInput } from './models/mapped-event.model';
import { Lineups } from './models/team.model';
import {
  extractYouTubeId,
  extractYouTubeStartSeconds,
  toYouTubeEmbed,
} from './models/youtube.util';
import {
  ActivityEntry,
  ClipEntry,
  GameFilter,
  GameRecord,
  GameStatus,
  STATUS_LABELS,
} from './models/workspace.view-models';
import { GameMapperStore } from './services/game-mapper-store.service';
import { GameMapperSuggestionService } from './services/game-mapper-suggestion.service';

type GameMapperView = 'list' | 'workspace';
type WorkspacePanel = 'activity' | 'clips';
type HalfOption = '1st Half' | '2nd Half';
type IntensityOption = 'Low' | 'Medium' | 'High';
type ActivityFilterOption = 'All' | 'Pass' | 'Shot' | 'Dribble' | 'Foul';

interface GameFilterOption {
  readonly id: GameFilter;
  readonly label: string;
}

interface QueueItem {
  readonly id: string;
  readonly label: string;
  readonly url: string;
  readonly videoId: string;
  readonly startSeconds: number | null;
  readonly thumbnailUrl: string;
  readonly sourceLabel: string;
  readonly sourceUrl: string;
}

interface PlayerChoice {
  readonly id: string;
  readonly name: string;
}

interface TeamChoice {
  readonly id: string;
  readonly name: string;
  readonly players: readonly PlayerChoice[];
}

interface YouTubePlayerReadyEvent {
  readonly target: YouTubePlayer;
}

interface YouTubePlayerStateChangeEvent {
  readonly data: number;
  readonly target: YouTubePlayer;
}

interface YouTubePlayerErrorEvent {
  // 2 = invalid id, 5 = HTML5 error, 100 = removed/private, 101 & 150 = embedding
  // disabled by the owner. Every one leaves an unplayable frame.
  readonly data: number;
  readonly target: YouTubePlayer;
}

interface YouTubePlayerOptions {
  readonly height?: string | number;
  readonly width?: string | number;
  readonly videoId?: string;
  readonly playerVars?: Record<string, unknown>;
  readonly events?: {
    readonly onReady?: (event: YouTubePlayerReadyEvent) => void;
    readonly onStateChange?: (event: YouTubePlayerStateChangeEvent) => void;
    readonly onError?: (event: YouTubePlayerErrorEvent) => void;
  };
}

interface YouTubePlayer {
  cueVideoById(videoId: string, startSeconds?: number): void;
  destroy(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  loadVideoById(videoId: string, startSeconds?: number): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
}

interface YouTubeNamespace {
  readonly Player: new (element: string | HTMLElement, options: YouTubePlayerOptions) => YouTubePlayer;
  readonly PlayerState: {
    readonly UNSTARTED: number;
    readonly ENDED: number;
    readonly PLAYING: number;
    readonly PAUSED: number;
    readonly BUFFERING: number;
    readonly CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: (() => void) | null;
  }
}

let youtubeIframeApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve();
  }

  if (window.YT?.Player) {
    return Promise.resolve();
  }

  if (youtubeIframeApiPromise) {
    return youtubeIframeApiPromise;
  }

  youtubeIframeApiPromise = new Promise<void>((resolve, reject) => {
    const scriptId = 'youtube-iframe-api';
    let settled = false;
    let timeoutId: ReturnType<typeof window.setTimeout> | null = null;

    const finish = (): void => {
      if (settled) {
        return;
      }
      settled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      resolve();
    };

    const fail = (error: Error): void => {
      if (settled) {
        return;
      }
      settled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      youtubeIframeApiPromise = null;
      reject(error);
    };

    const pollForPlayer = (): void => {
      if (window.YT?.Player) {
        finish();
        return;
      }
      if (!settled) {
        window.setTimeout(pollForPlayer, 50);
      }
    };

    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.defer = true;
      script.onerror = () => fail(new Error('Failed to load the YouTube IFrame API.'));
      document.head.append(script);
    }

    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      finish();
    };

    timeoutId = window.setTimeout(() => {
      fail(new Error('Timed out waiting for the YouTube IFrame API.'));
    }, 10000);
    pollForPlayer();
  });

  return youtubeIframeApiPromise;
}

import { TranslatePipe } from '../shared/i18n/translate.pipe';

@Component({
  selector: 'app-game-mapper-page',
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, TranslatePipe],
  templateUrl: './game-mapper.page.html',
  styleUrl: './game-mapper.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameMapperPage implements OnInit, AfterViewInit, OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly store = inject(GameMapperStore);
  private readonly suggestionService = inject(GameMapperSuggestionService);
  private readonly logger = inject(LoggerService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild('playerHost') private playerHostRef?: ElementRef<HTMLElement>;
  private player: YouTubePlayer | null = null;
  private playerProgressTimer: ReturnType<typeof window.setInterval> | null = null;
  private playerProgressFrame: number | null = null;
  private pendingPlayerVideoId: string | null = null;
  private pendingPlayerStartSeconds: number | null = null;
  private pendingPlayerShouldPlay = false;
  private playerMountSerial = 0;
  private playerReady = false;
  private playerInitializationPromise: Promise<void> | null = null;
  private initializingPlayerVideoId: string | null = null;
  private initializingPlayerStartSeconds: number | null = null;
  private initializingPlayerShouldPlay = false;
  private playerLifecycleDestroyed = false;

  private readonly markDestroyed = this.destroyRef.onDestroy(() => {
    this.playerLifecycleDestroyed = true;
  });

  // Seeded from the live backend in ngOnInit via GameMapperStore. Starts empty;
  // the list renders once the games request resolves.
  protected readonly games = signal<readonly GameRecord[]>([]);

  protected readonly query = signal('');
  protected readonly statusFilter = signal<GameFilter>('all');
  protected readonly selectedGameId = signal<string>('');
  protected readonly viewMode = signal<GameMapperView>('list');
  protected readonly quickAddOpen = signal(false);
  protected readonly activePanel = signal<WorkspacePanel | null>(null);
  protected readonly hasPanel = computed(() => this.activePanel() !== null);
  protected readonly pitchColumns = ['L', 'LC', 'C', 'RC', 'R'] as const;
  protected readonly topRows = [1, 2, 3, 4] as const;
  protected readonly bottomRows = [1, 2, 3, 4] as const;
  protected readonly midfieldZones = [
    { label: 'LM', id: 'LM' },
    { label: 'CM', id: 'CM' },
    { label: 'RM', id: 'RM' },
  ] as const;
  protected readonly selectedZone = signal('RC3');
  // The home/away teams + players for the open game, loaded live from the backend
  // so a mapped event carries the real teamId/playerId the contract requires.
  protected readonly lineups = signal<Lineups | null>(null);
  protected readonly teamChoices = computed<readonly TeamChoice[]>(() => {
    const lineups = this.lineups();
    if (!lineups) {
      return [];
    }
    return [lineups.home, lineups.away].map((team) => ({
      id: team.id,
      name: team.name,
      players: team.players.map((player) => ({ id: player.id, name: player.displayName })),
    }));
  });
  protected readonly selectedTeam = signal('');
  protected readonly selectedTeamId = signal('');
  protected readonly selectedPlayer = signal('');
  protected readonly selectedPlayerId = signal('');
  // Set while a write is in flight, and a user-facing message when one fails, so
  // the workspace gives feedback instead of silently dropping a save.
  protected readonly saving = signal(false);
  protected readonly writeError = signal<string | null>(null);
  protected readonly selectedHalf = signal<HalfOption>('1st Half');
  protected readonly selectedTime = signal('');
  protected readonly selectedIntensity = signal<IntensityOption>('Medium');
  protected readonly selectedAction = signal('');
  protected readonly selectedOutcome = signal('');

  protected readonly isStep1Complete = computed(() => this.selectedTeam() !== '' && this.selectedPlayer() !== '');
  protected readonly isStep2Complete = computed(() => this.isStep1Complete() && this.selectedAction() !== '');
  protected readonly activityFilter = signal<ActivityFilterOption>('All');
  protected readonly activityFilterOpen = signal(false);
  protected readonly activityEditOpen = signal(false);
  protected readonly activityEditId = signal<string | null>(null);
  protected readonly activityEditMinute = signal('');
  protected readonly activityEditTeam = signal('');
  protected readonly activityEditPlayer = signal('');
  protected readonly activityEditAction = signal('');
  protected readonly activityEditOutcome = signal('');
  protected readonly activityEditZone = signal('');
  protected readonly activityEditMappedBy = signal('');
  protected readonly teamDropdownOpen = signal(false);
  protected readonly playerDropdownOpen = signal(false);
  protected readonly halfDropdownOpen = signal(false);
  protected readonly actionOptions = [
    { id: 'Pass', label: 'Pass', icon: 'sports_soccer' },
    { id: 'Shot', label: 'Shot', icon: 'my_location' },
    { id: 'Cross', label: 'Cross', icon: 'call_made' },
    { id: 'Dribble', label: 'Dribble', icon: 'directions_run' },
    { id: 'Tackle', label: 'Tackle', icon: 'sports_handball' },
    { id: 'Interception', label: 'Interception', icon: 'target' },
    { id: 'Clearance', label: 'Clearance', icon: 'keyboard_double_arrow_up' },
    { id: 'Foul', label: 'Foul', icon: 'report' },
    { id: 'Others', label: 'Others', icon: 'more_horiz' },
  ] as const;
  protected readonly outcomeOptions = [
    { id: 'Complete', label: 'Complete', icon: 'check_circle' },
    { id: 'Incomplete', label: 'Incomplete', icon: 'cancel' },
    { id: 'On target', label: 'On target', icon: 'radio_button_checked' },
    { id: 'Off target', label: 'Off target', icon: 'radio_button_unchecked' },
    { id: 'Won', label: 'Won', icon: 'emoji_events' },
    { id: 'Lost', label: 'Lost', icon: 'dangerous' },
  ] as const;
  protected readonly intensityOptions = ['Low', 'Medium', 'High'] as const;
  protected readonly halfOptions = ['1st Half', '2nd Half'] as const;
  protected readonly activityFilterOptions = ['All', 'Pass', 'Shot', 'Dribble', 'Foul'] as const;

  // Seeded per game from the live backend when a game is opened (loadWorkspace).
  protected readonly activityEntries = signal<readonly ActivityEntry[]>([]);

  protected readonly clipEntries = signal<readonly ClipEntry[]>([]);
  protected readonly clipCreateStart = signal('');
  protected readonly clipCreateEnd = signal('');
  protected readonly clipCreateTitle = signal('');
  protected readonly clipCreateComment = signal('');
  protected readonly clipCreateValidationMessage = computed(() => {
    const startSec = this.parseClockValue(this.clipCreateStart());
    const endSec = this.parseClockValue(this.clipCreateEnd());
    if (startSec === null || endSec === null) {
      return 'Start and end times must use mm:ss format.';
    }
    if (endSec <= startSec) {
      return 'End time must be after start time.';
    }
    return null;
  });

  // Labels match the status pills exactly (the store maps the three backend
  // statuses onto ready/live/archived). 'mapped' and 'review' never occur, so
  // they are not offered as filters.
  protected readonly statusFilters: readonly GameFilterOption[] = [
    { id: 'all', label: 'All games' },
    { id: 'ready', label: 'In Queue' },
    { id: 'live', label: 'In Progress' },
    { id: 'archived', label: 'Done' },
  ];

  protected readonly filteredGames = computed(() => {
    const query = this.query().trim().toLowerCase();
    const status = this.statusFilter();

    return this.games().filter((game) => {
      const matchesQuery =
        query.length === 0 ||
        [game.homeTeam, game.awayTeam, game.league, game.venue].some((value) =>
          value.toLowerCase().includes(query),
        );
      const matchesStatus = status === 'all' ? true : game.status === status;
      return matchesQuery && matchesStatus;
    });
  });

  protected readonly statusCounts = computed<Record<GameFilter, number>>(() => {
    const all = this.games();
    return {
      all: all.length,
      ready: all.filter((game) => game.status === 'ready').length,
      mapped: all.filter((game) => game.status === 'mapped').length,
      live: all.filter((game) => game.status === 'live').length,
      review: all.filter((game) => game.status === 'review').length,
      archived: all.filter((game) => game.status === 'archived').length,
    };
  });

  protected readonly playerOptions = computed<readonly string[]>(() => {
    const team = this.teamChoices().find((option) => option.name === this.selectedTeam());
    return team?.players.map((player) => player.name) ?? [];
  });

  protected readonly canAddEvent = computed(
    () =>
      !this.saving() &&
      this.selectedTeamId() !== '' &&
      this.selectedPlayerId() !== '' &&
      this.selectedAction() !== '' &&
      this.selectedOutcome() !== '' &&
      this.parseClockValue(this.selectedTime()) !== null,
  );

  protected readonly canSuggestEvent = computed(
    () => !this.saving() && this.selectedGame() !== null,
  );

  protected readonly filteredActivityEntries = computed(() => {
    const filter = this.activityFilter();
    if (filter === 'All') {
      return this.activityEntries();
    }

    return this.activityEntries().filter((entry) => entry.action === filter);
  });

  protected readonly selectedGame = computed(() => {
    const selectedId = this.selectedGameId();
    return (
      this.games().find((game) => game.id === selectedId) ??
      this.filteredGames()[0] ??
      this.games()[0] ??
      null
    );
  });

  // The workspace video queue. Seeded with the selected game's own match video,
  // then the user pastes more YouTube links to line up clips and play through them
  // one after another. activeQueueIndex is what the player is currently showing.
  protected readonly videoQueue = signal<readonly QueueItem[]>([]);
  protected readonly activeQueueIndex = signal(0);
  private readonly queueHistory = signal<readonly number[]>([]);
  protected readonly videoUrlDraft = signal('');
  private nextClipNumber = 1;

  protected readonly activeQueueItem = computed(
    () => this.videoQueue()[this.activeQueueIndex()] ?? null,
  );

  protected readonly activeVideoUrl = computed(
    () => this.activeQueueItem()?.url ?? this.selectedGame()?.videoUrl ?? '',
  );

  protected readonly activeVideoId = computed(
    () => this.activeQueueItem()?.videoId ?? extractYouTubeId(this.selectedGame()?.videoUrl ?? '') ?? '',
  );
  protected readonly activeVideoStartSeconds = computed(
    () =>
      this.activeQueueItem()?.startSeconds ??
      extractYouTubeStartSeconds(this.selectedGame()?.videoUrl ?? '') ??
      null,
  );
  protected readonly playerDuration = signal(0);
  protected readonly playerCurrentTime = signal(0);
  // Set when the YouTube IFrame API reports a fatal error for the cued video, most
  // commonly an owner who has disabled embedding (codes 101/150). The player area
  // then shows an explanatory state instead of a silent, dead frame.
  protected readonly playerEmbedError = signal(false);
  protected readonly timelineMarkers = computed(() => this.buildTimelineMarkers());
  protected readonly timelineSegments = computed(() => this.buildTimelineClipSegments());
  protected readonly timelineProgressPercent = computed(() => {
    const duration = this.playerDuration();
    if (duration <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, (this.playerCurrentTime() / duration) * 100));
  });

  // True only when the queue draft cannot be converted into a usable YouTube
  // clip source. Recognized YouTube URLs with no extractable id get a clearer
  // message than generic non-YouTube links.
  protected readonly queueUrlErrorMessage = computed(() => this.getQueueUrlErrorMessage());

  protected readonly videoUrlInvalid = computed(() => this.queueUrlErrorMessage() !== null);

  protected readonly canAddToQueue = computed(() => {
    const draft = this.videoUrlDraft().trim();
    return draft.length > 0 && this.queueUrlErrorMessage() === null;
  });

  protected readonly selectedGameTitle = computed(() => {
    const game = this.selectedGame();
    return game ? game.homeTeam + ' vs ' + game.awayTeam : 'Game Mapper';
  });

  protected readonly selectedGameSubtitle = computed(() => {
    const game = this.selectedGame();
    return game ? game.league + ' · ' + game.venue : 'Open a game from the list to start mapping.';
  });

  protected readonly selectedActionOption = computed(
    () => this.actionOptions.find((option) => option.id === this.selectedAction()) ?? null,
  );

  protected readonly selectedOutcomeOption = computed(
    () => this.outcomeOptions.find((option) => option.id === this.selectedOutcome()) ?? null,
  );

  protected readonly selectedTimeLabel = computed(() => this.selectedTime().trim() || '---');
  protected readonly selectedTeamLabel = computed(() => this.selectedTeam().trim() || '---');
  protected readonly selectedPlayerLabel = computed(() => this.selectedPlayer().trim() || '---');
  protected readonly selectedZoneLabel = computed(() => this.selectedZone().trim() || '---');
  protected readonly mappedByLabel = computed(() => this.auth.currentUser()?.displayName?.trim() || '---');
  protected readonly selectedActionLabel = computed(() => this.selectedActionOption()?.label ?? '---');
  protected readonly selectedActionIcon = computed(() => this.selectedActionOption()?.icon ?? 'help');
  protected readonly selectedOutcomeLabel = computed(() => this.selectedOutcomeOption()?.label ?? '---');
  protected readonly selectedOutcomeIcon = computed(() => this.selectedOutcomeOption()?.icon ?? 'help');
  protected readonly selectedOutcomeTone = computed(() =>
    this.selectedOutcome().trim().length === 0 ? 'warning' : this.activityTone(this.selectedOutcome()),
  );

  protected readonly activityFilterLabel = computed(() =>
    this.activityFilter() === 'All' ? 'Filter' : this.activityFilter(),
  );

  protected readonly teamDropdownLabel = computed(() => this.selectedTeam() || 'Select Team');
  protected readonly playerDropdownLabel = computed(() => this.selectedPlayer() || 'Select Player');
  protected readonly halfDropdownLabel = computed(() => this.selectedHalf() || 'Select Half');

  protected selectGame(gameId: string): void {
    this.selectedGameId.set(gameId);
    this.viewMode.set('workspace');
    this.quickAddOpen.set(false);
    this.activePanel.set(null);
    this.closeActivityEditor();
    this.loadWorkspace(gameId);
    this.resetQueueForSelectedGame();
  }

  // Loads the games list from the live backend and resolves the demo game by its
  // stable slug (never its id - the ephemeral backend regenerates ids on cold
  // start). The selected game's events and clips are pre-fetched so the workspace
  // opens with live data.
  private loadGames(): void {
    this.store
      .loadGames$()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((games) => {
        this.games.set(games);
        const preferred =
          games.find((game) => game.slug === GameMapperStore.DEFAULT_GAME_SLUG) ?? games[0] ?? null;
        if (preferred && this.selectedGameId() === '') {
          this.selectedGameId.set(preferred.id);
          this.loadWorkspace(preferred.id);
          this.resetQueueForSelectedGame();
        }
      });
  }

  private loadWorkspace(gameId: string): void {
    if (!gameId) {
      return;
    }

    this.writeError.set(null);
    this.store
      .loadWorkspace$(gameId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ activity, clips }) => {
        this.activityEntries.set(activity);
        this.clipEntries.set(clips);
      });

    // The team/player pickers are driven by the open game's real lineup, so reset
    // any prior selection and reload it whenever the workspace changes games.
    this.resetEventSelection();
    this.store
      .loadLineups$(gameId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lineups) => this.lineups.set(lineups));
  }

  private resetEventSelection(): void {
    this.selectedTeam.set('');
    this.selectedTeamId.set('');
    this.selectedPlayer.set('');
    this.selectedPlayerId.set('');
    this.selectedAction.set('');
    this.selectedOutcome.set('');
  }

  protected addToQueue(): void {
    const draft = this.videoUrlDraft().trim();
    if (draft.length === 0 || toYouTubeEmbed(draft) === null) {
      return;
    }

    const item: QueueItem = {
      id: 'q-' + Date.now(),
      label: 'Clip ' + this.nextClipNumber++,
      url: draft,
      videoId: extractYouTubeId(draft) ?? '',
      startSeconds: extractYouTubeStartSeconds(draft),
      thumbnailUrl: this.buildYouTubeThumbnailUrl(extractYouTubeId(draft)),
      sourceLabel: this.buildQueueSourceLabel(draft),
      sourceUrl: this.buildQueueSourceUrl(draft),
    };
    this.videoQueue.update((queue) => [...queue, item]);
    this.videoUrlDraft.set('');
  }

  protected playQueueItem(index: number): void {
    if (index >= 0 && index < this.videoQueue().length) {
      this.switchQueueItem(index, false);
    }
  }

  protected removeQueueItem(index: number): void {
    this.videoQueue.update((queue) => queue.filter((_, i) => i !== index));
    this.pruneQueueHistory(index);

    const lastIndex = this.videoQueue().length - 1;
    this.activeQueueIndex.update((active) => {
      if (lastIndex < 0) {
        return 0;
      }
      if (index < active) {
        return active - 1;
      }
      return Math.min(active, lastIndex);
    });
    this.syncPlayerSource();
  }

  protected previousInQueue(): void {
    const history = this.queueHistory();
    const previousIndex = history.at(-1);
    if (previousIndex !== undefined && previousIndex >= 0 && previousIndex < this.videoQueue().length) {
      this.queueHistory.set(history.slice(0, -1));
      this.activeQueueIndex.set(previousIndex);
      this.syncPlayerSource(true);
      return;
    }

    this.switchQueueItem(Math.max(0, this.activeQueueIndex() - 1), true, false);
  }

  protected nextInQueue(): void {
    this.switchQueueItem(Math.min(this.videoQueue().length - 1, this.activeQueueIndex() + 1), true);
  }

  private resetQueueForSelectedGame(): void {
    const game = this.games().find((candidate) => candidate.id === this.selectedGameId());
    this.queueHistory.set([]);
    this.videoQueue.set(
      game
        ? [
            {
              id: 'q-match',
              label: 'Match video',
              url: game.videoUrl,
              videoId: extractYouTubeId(game.videoUrl) ?? '',
              startSeconds: extractYouTubeStartSeconds(game.videoUrl),
              thumbnailUrl: this.buildYouTubeThumbnailUrl(extractYouTubeId(game.videoUrl)),
              sourceLabel: this.buildQueueSourceLabel(game.videoUrl),
              sourceUrl: this.buildQueueSourceUrl(game.videoUrl),
            },
          ]
        : [],
    );
    this.activeQueueIndex.set(0);
    this.videoUrlDraft.set('');
    this.nextClipNumber = 1;
    this.syncPlayerSource();
  }

  protected backToList(): void {
    this.viewMode.set('list');
    this.quickAddOpen.set(false);
    this.activePanel.set(null);
    this.closeActivityEditor();
    this.stopPlayerProgressTracking();
  }

  protected clearSearch(): void {
    this.query.set('');
  }

  protected selectZone(zone: string): void {
    this.selectedZone.set(zone);
  }

  protected toggleTeamDropdown(): void {
    this.teamDropdownOpen.update((open) => !open);
    this.playerDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
  }

  protected closeTeamDropdown(): void {
    this.teamDropdownOpen.set(false);
  }

  protected selectTeam(teamName: string): void {
    this.selectedTeam.set(teamName);
    const team = this.teamChoices().find((option) => option.name === teamName);
    this.selectedTeamId.set(team?.id ?? '');
    this.selectedPlayer.set('');
    this.selectedPlayerId.set('');
    this.teamDropdownOpen.set(false);
  }

  protected togglePlayerDropdown(): void {
    this.playerDropdownOpen.update((open) => !open);
    this.teamDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
  }

  protected closePlayerDropdown(): void {
    this.playerDropdownOpen.set(false);
  }

  protected selectPlayer(playerName: string): void {
    this.selectedPlayer.set(playerName);
    const team = this.teamChoices().find((option) => option.id === this.selectedTeamId());
    const player = team?.players.find((candidate) => candidate.name === playerName);
    this.selectedPlayerId.set(player?.id ?? '');
    this.playerDropdownOpen.set(false);
  }

  protected toggleHalfDropdown(): void {
    this.halfDropdownOpen.update((open) => !open);
    this.teamDropdownOpen.set(false);
    this.playerDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
  }

  protected closeHalfDropdown(): void {
    this.halfDropdownOpen.set(false);
  }

  protected selectHalf(half: HalfOption | string): void {
    this.selectedHalf.set(half as HalfOption);
    this.halfDropdownOpen.set(false);
  }

  protected selectAction(actionId: string): void {
    this.selectedAction.set(actionId);
  }

  protected selectOutcome(outcomeId: string): void {
    this.selectedOutcome.set(outcomeId);
  }

  protected selectIntensity(intensity: IntensityOption): void {
    this.selectedIntensity.set(intensity);
  }

  protected onSelectedTimeInput(value: string): void {
    this.selectedTime.set(this.normalizeClockDraft(value));
  }

  protected onSelectedTimeBlur(): void {
    this.setSelectedTime(this.selectedTime());
  }

  protected toggleActivityFilterMenu(): void {
    this.activityFilterOpen.update((open) => !open);
    this.teamDropdownOpen.set(false);
    this.playerDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
  }

  protected closeActivityFilterMenu(): void {
    this.activityFilterOpen.set(false);
  }

  protected selectActivityFilter(filter: ActivityFilterOption): void {
    this.activityFilter.set(filter);
    this.activityFilterOpen.set(false);
  }

  protected openActivityEditor(entry: ActivityEntry): void {
    this.activityEditId.set(entry.id);
    this.activityEditMinute.set(entry.minute);
    this.activityEditTeam.set(entry.team);
    this.activityEditPlayer.set(entry.player);
    this.activityEditAction.set(entry.action);
    this.activityEditOutcome.set(entry.outcome);
    this.activityEditZone.set(entry.zone);
    this.activityEditMappedBy.set(entry.mappedBy);
    this.activityEditOpen.set(true);
    this.quickAddOpen.set(false);
    this.activePanel.set(null);
    this.activityFilterOpen.set(false);
  }

  protected closeActivityEditor(): void {
    this.activityEditOpen.set(false);
    this.activityEditId.set(null);
  }

  protected saveActivityEdit(): void {
    const activityId = this.activityEditId();
    if (activityId === null) {
      return;
    }

    this.activityEntries.update((entries) =>
      entries.map((entry) =>
        entry.id === activityId
          ? {
              ...entry,
              minute: this.activityEditMinute().trim() || entry.minute,
              team: this.activityEditTeam().trim() || entry.team,
              player: this.activityEditPlayer().trim() || entry.player,
              action: this.activityEditAction().trim() || entry.action,
              outcome: this.activityEditOutcome().trim() || entry.outcome,
              zone: this.activityEditZone().trim() || entry.zone,
              mappedBy: this.activityEditMappedBy().trim() || entry.mappedBy,
            }
          : entry,
      ),
    );
    this.closeActivityEditor();
  }

  protected deleteActivityEntry(entryId: string): void {
    const previous = this.activityEntries();
    // Drop it immediately for a responsive feel, then restore if the delete fails.
    this.activityEntries.update((entries) => entries.filter((entry) => entry.id !== entryId));
    if (this.activityEditId() === entryId) {
      this.closeActivityEditor();
    }

    this.store
      .removeEvent$(entryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          this.activityEntries.set(previous);
          this.writeError.set('Could not delete the event. Try again.');
        },
      });
  }

  protected exportCsv(): void {
    const gameId = this.selectedGameId();
    if (!gameId || typeof window === 'undefined') {
      return;
    }

    this.store
      .exportEvents$(gameId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `${this.selectedGame()?.slug ?? 'game'}-events.csv`;
          anchor.click();
          window.URL.revokeObjectURL(url);
        },
        error: () => this.writeError.set('Could not export the CSV. Try again.'),
      });
  }

  protected togglePanel(panel: WorkspacePanel): void {
    const nextPanel = this.activePanel() === panel ? null : panel;
    this.quickAddOpen.set(false);
    this.closeActivityEditor();
    this.activePanel.set(nextPanel);
    if (nextPanel === 'clips') {
      this.prefillClipDraft();
    }
    this.activityFilterOpen.set(false);
  }

  protected closePanel(): void {
    this.quickAddOpen.set(false);
    this.activePanel.set(null);
    this.activityFilterOpen.set(false);
    this.closeActivityEditor();
  }

  protected toggleQuickAddOverlay(): void {
    const nextOpen = !this.quickAddOpen();
    this.quickAddOpen.set(nextOpen);
    if (nextOpen) {
      this.activePanel.set(null);
      this.closeActivityEditor();
    }
    this.teamDropdownOpen.set(false);
    this.playerDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
  }

  protected closeQuickAddOverlay(): void {
    this.quickAddOpen.set(false);
    this.teamDropdownOpen.set(false);
    this.playerDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
    this.closeActivityEditor();
  }

  ngOnInit(): void {
    this.loadGames();
  }

  ngAfterViewInit(): void {
    this.syncPlayerSource();
  }

  ngOnDestroy(): void {
    this.stopPlayerProgressTracking();
      this.player?.destroy?.();
    this.player = null;
    this.pendingPlayerVideoId = null;
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!(event.target instanceof Node)) {
      return;
    }

    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.teamDropdownOpen.set(false);
      this.playerDropdownOpen.set(false);
      this.halfDropdownOpen.set(false);
      this.activityFilterOpen.set(false);
      this.quickAddOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onDocumentEscape(): void {
    this.teamDropdownOpen.set(false);
    this.playerDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
    this.quickAddOpen.set(false);
    this.activePanel.set(null);
    this.closeActivityEditor();
  }

  protected addEvent(): void {
    if (this.saving()) {
      return;
    }

    const gameId = this.selectedGameId();
    const teamId = this.selectedTeamId();
    const playerId = this.selectedPlayerId();
    const videoTimestampSec = this.parseClockValue(this.selectedTime());
    const action = this.toEventAction(this.selectedAction());
    const outcome = this.toEventOutcome(this.selectedOutcome());

    if (!gameId || !teamId || !playerId || videoTimestampSec === null || !action || !outcome) {
      this.writeError.set('Pick a team, player, action, outcome and a valid time (mm:ss) first.');
      return;
    }

    const input: CreateEventInput = {
      videoTimestampSec,
      half: this.toEventHalf(this.selectedHalf()),
      teamId,
      playerId,
      action,
      outcome,
      intensity: this.toEventIntensity(this.selectedIntensity()),
      zone: this.toCanonicalZone(this.selectedZone()),
    };

    this.writeError.set(null);
    this.saving.set(true);
    this.store
      .createEvent$(gameId, input)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (entry) => {
          this.activityEntries.update((entries) => [entry, ...entries]);
          this.selectedAction.set('');
          this.selectedOutcome.set('');
          this.saving.set(false);
        },
        error: () => {
          this.writeError.set('Could not save the event. Check your connection and try again.');
          this.saving.set(false);
        },
      });
  }

  protected applyEventSuggestion(): void {
    if (!this.canSuggestEvent()) {
      return;
    }

    let suggestion;
    try {
      suggestion = this.suggestionService.suggestEvent({
        currentTimeSec: this.resolveSuggestionTimestamp(),
        selectedHalf: this.toEventHalf(this.selectedHalf()),
        selectedTeamId: this.selectedTeamId(),
        selectedTeamName: this.selectedTeam(),
        selectedPlayerId: this.selectedPlayerId(),
        selectedPlayerName: this.selectedPlayer(),
        selectedActionLabel: this.selectedActionOption()?.label ?? null,
        selectedOutcomeLabel: this.selectedOutcomeOption()?.label ?? null,
        selectedZone: this.selectedZone(),
        lineups: this.lineups(),
        activityEntries: this.activityEntries(),
      });
    } catch (error) {
      this.logger.error('Game mapper suggestion failed.', error);
      this.writeError.set('AI Suggest is unavailable right now. You can keep mapping manually.');
      return;
    }

    if (!suggestion) {
      this.writeError.set('Could not build a suggestion yet. Open the game and wait for the lineup data to load, or choose the team and player manually.');
      return;
    }

    this.writeError.set(null);
    this.setSelectedTime(suggestion.videoTimestamp);
    this.selectedHalf.set(suggestion.half === 'second' ? '2nd Half' : '1st Half');
    this.selectedTeam.set(suggestion.teamName);
    this.selectedTeamId.set(suggestion.teamId);
    this.selectedPlayer.set(suggestion.playerName);
    this.selectedPlayerId.set(suggestion.playerId);
    this.selectedAction.set(suggestion.actionLabel);
    this.selectedOutcome.set(suggestion.outcomeLabel);
    this.selectedZone.set(suggestion.zone);
    this.teamDropdownOpen.set(false);
    this.playerDropdownOpen.set(false);
    this.halfDropdownOpen.set(false);
    this.activityFilterOpen.set(false);
  }

  // UI labels -> contract enums. The pitch grid paints friendly column labels
  // (L/LC/C/RC/R) but the backend zone is A-E + 1-8, so map the column letters and
  // keep the row (top rows are 1-4, the template already stores the bottom half as
  // 5-8). The midfield band has no A-E/1-8 cell, and real data never uses it, so it
  // maps to the central column on the halfway line.
  private toEventAction(label: string): EventAction | null {
    const map: Record<string, EventAction> = {
      Pass: 'pass',
      Shot: 'shot',
      Cross: 'cross',
      Dribble: 'dribble',
      Tackle: 'tackle',
      Interception: 'interception',
      Clearance: 'clearance',
      Foul: 'foul',
      Others: 'other',
    };
    return map[label] ?? null;
  }

  private toEventOutcome(label: string): EventOutcome | null {
    const map: Record<string, EventOutcome> = {
      Complete: 'complete',
      Incomplete: 'incomplete',
      'On target': 'on_target',
      'Off target': 'off_target',
      Won: 'won',
      Lost: 'lost',
    };
    return map[label] ?? null;
  }

  private toEventHalf(label: string): EventHalf {
    return label === '2nd Half' ? 'second' : 'first';
  }

  private toEventIntensity(label: string): EventIntensity {
    const value = label.toLowerCase();
    return value === 'low' || value === 'high' ? value : 'medium';
  }

  private toCanonicalZone(zone: string): string {
    const midfield: Record<string, string> = { LM: 'A4', CM: 'C4', RM: 'E4' };
    if (midfield[zone]) {
      return midfield[zone];
    }
    const columns: Record<string, string> = { L: 'A', LC: 'B', C: 'C', RC: 'D', R: 'E' };
    const match = /^([A-Z]+)([1-8])$/.exec(zone);
    const column = match ? columns[match[1] ?? ''] : undefined;
    if (match && column) {
      return `${column}${match[2]}`;
    }
    return 'C4';
  }

  private getQueueUrlErrorMessage(): string | null {
    const draft = this.videoUrlDraft().trim();
    if (draft.length === 0) {
      return null;
    }

    if (toYouTubeEmbed(draft) !== null) {
      return null;
    }

    if (this.isRecognizedYouTubeUrl(draft)) {
      return "That YouTube link doesn't expose a video id. Paste a full watch, short, live, or embed link.";
    }

    return 'That does not look like a YouTube link.';
  }

  private isRecognizedYouTubeUrl(value: string): boolean {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return false;
    }

    const host = url.hostname.toLowerCase();
    return host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com' || host === 'youtu.be';
  }

  private setSelectedTime(value: string): void {
    this.selectedTime.set(this.formatClockInput(value, this.playerDuration() > 0 ? this.playerDuration() : null));
  }

  private clampSelectedTimeToDuration(): void {
    const duration = this.playerDuration();
    if (duration <= 0) {
      return;
    }

    this.selectedTime.set(this.formatClockInput(this.selectedTime(), duration));
  }

  private resolveSuggestionTimestamp(): number | null {
    const playerTime = this.playerCurrentTime();
    if (playerTime > 0) {
      return Math.floor(playerTime);
    }

    return this.parseClockValue(this.selectedTime());
  }

  protected createClip(): void {
    if (this.saving()) {
      return;
    }

    const validationMessage = this.clipCreateValidationMessage();
    if (validationMessage !== null) {
      this.writeError.set(validationMessage);
      return;
    }

    const gameId = this.selectedGameId();
    const startSec = this.parseClockValue(this.clipCreateStart());
    const endSec = this.parseClockValue(this.clipCreateEnd());
    if (!gameId || startSec === null || endSec === null) {
      return;
    }

    const comment = this.clipCreateComment().trim();
    const input: CreateClipInput = {
      startSec,
      endSec,
      title: this.clipCreateTitle().trim() || this.defaultClipTitle(),
      comment: comment.length > 0 ? comment : null,
    };

    this.writeError.set(null);
    this.saving.set(true);
    this.store
      .createClip$(gameId, input)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (clip) => {
          this.clipEntries.update((entries) => [clip, ...entries]);
          this.clipCreateTitle.set('');
          this.clipCreateComment.set('');
          this.clipCreateStart.set(this.clipDefaultStartClockValue());
          this.clipCreateEnd.set(this.clipDefaultEndClockValue());
          this.saving.set(false);
        },
        error: () => {
          this.writeError.set('Could not save the clip. Try again.');
          this.saving.set(false);
        },
      });
  }

  protected openClipInYouTube(clip: ClipEntry): void {
    if (typeof window === 'undefined') {
      return;
    }

    const sourceVideoId = this.activeVideoId() ?? extractYouTubeId(this.selectedGame()?.videoUrl ?? '');
    if (!sourceVideoId) {
      return;
    }

    const startSeconds = this.parseClockValue(clip.range.split(' - ')[0] ?? '');
    const clipUrl =
      `https://www.youtube.com/watch?v=${sourceVideoId}` +
      (startSeconds !== null ? `&t=${Math.max(0, Math.floor(startSeconds))}s` : '');

    window.open(clipUrl, '_blank', 'noopener,noreferrer');
  }

  protected prefillClipDraft(): void {
    const defaultStart = this.clipDefaultStartClockValue();
    const defaultEnd = this.clipDefaultEndClockValue();
    if (!this.clipCreateStart().trim()) {
      this.clipCreateStart.set(defaultStart);
    }
    if (!this.clipCreateEnd().trim()) {
      this.clipCreateEnd.set(defaultEnd);
    }
    if (!this.clipCreateTitle().trim()) {
      this.clipCreateTitle.set(this.defaultClipTitle());
    }
  }

  protected activityTone(outcome: string): 'success' | 'warning' | 'danger' {
    const normalized = outcome.trim().toLowerCase();
    if (normalized === 'complete' || normalized === 'on target' || normalized === 'won') {
      return 'success';
    }
    if (normalized === 'incomplete' || normalized === 'blocked' || normalized === 'lost' || normalized === 'off target') {
      return 'danger';
    }
    return 'warning';
  }

  protected isClipCommentVisible(comment: string | null): boolean {
    return comment !== null && comment.trim().length > 0;
  }

  protected formatKickoff(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return iso;
    }

    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  protected getStatusLabel(status: GameStatus): string {
    return STATUS_LABELS[status];
  }

  protected trackByGame(_index: number, game: GameRecord): string {
    return game.id;
  }

  protected trackByClip(_index: number, clip: ClipEntry): string {
    return clip.id;
  }

  private defaultClipTitle(): string {
    const game = this.selectedGame();
    const primary = game ? `${game.homeTeam} vs ${game.awayTeam}` : 'Match clip';
    return `${primary} highlight`;
  }

  private clipDefaultStartClockValue(): string {
    return this.formatClockValue(60);
  }

  private clipDefaultEndClockValue(): string {
    const duration = this.playerDuration();
    if (duration > 0) {
      return this.formatClockValue(duration);
    }
    return this.formatClockValue(120);
  }

  private clipTimelineSegmentColor(clip: ClipEntry): string {
    const palette = ['#60a5fa', '#34d399', '#f472b6', '#f59e0b', '#a78bfa', '#22d3ee', '#fb7185'];
    const seed = `${clip.id}|${clip.title}|${clip.range}`;
    let hash = 0;

    for (let index = 0; index < seed.length; index += 1) {
      hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
    }

    return palette[hash % palette.length] ?? palette[0];
  }

  private async initializePlayer(): Promise<void> {
    const host = this.playerHostRef?.nativeElement;
    if (!host) {
      return;
    }

    if (this.playerInitializationPromise) {
      await this.playerInitializationPromise;
      return;
    }

    try {
      this.playerInitializationPromise = (async () => {
        const initialVideoId = this.pendingPlayerVideoId ?? this.activeVideoId();
        if (!initialVideoId) {
          return;
        }

        const initialStartSeconds = this.pendingPlayerVideoId
          ? this.pendingPlayerStartSeconds ?? 0
          : this.activeVideoStartSeconds() ?? 0;

        this.initializingPlayerVideoId = initialVideoId;
        this.initializingPlayerStartSeconds = initialStartSeconds;
        this.initializingPlayerShouldPlay = this.pendingPlayerShouldPlay;

        await loadYouTubeIframeApi();
        if (this.playerLifecycleDestroyed || !host.isConnected) {
          return;
        }

        const yt = window.YT;
        if (!yt?.Player) {
          return;
        }

        this.player?.destroy?.();
        this.playerReady = false;
        host.replaceChildren();
        const mount = document.createElement('div');
        const mountId = `game-mapper-player-${this.playerMountSerial++}`;
        mount.id = mountId;
        mount.className = 'game-mapper-page__player-frame';
        mount.style.width = '100%';
        mount.style.height = '100%';
        host.append(mount);
        this.player = new yt.Player(mountId, {
          height: '100%',
          width: '100%',
          ...(initialVideoId ? { videoId: initialVideoId } : {}),
          playerVars: {
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
            autoplay: this.pendingPlayerShouldPlay ? 1 : 0,
            start: initialStartSeconds,
          },
          events: {
            onReady: (event) => this.onPlayerReady(event),
            onStateChange: (event) => this.onPlayerStateChange(event),
            onError: (event) => this.onPlayerError(event),
          },
        });
      })();
      await this.playerInitializationPromise;
    } catch (error) {
      this.logger.error('Failed to initialize the YouTube player.', error);
    } finally {
      this.initializingPlayerVideoId = null;
      this.initializingPlayerStartSeconds = null;
      this.initializingPlayerShouldPlay = false;
      this.playerInitializationPromise = null;
    }
  }

  private onPlayerReady(event: YouTubePlayerReadyEvent): void {
    this.player = event.target;
    this.playerReady = true;
    this.playerDuration.set(Math.max(0, Math.floor(event.target.getDuration())));
    this.clampSelectedTimeToDuration();
    const pendingVideoId = this.pendingPlayerVideoId;
    const pendingStartSeconds = this.pendingPlayerStartSeconds ?? 0;
    const shouldPlay = this.pendingPlayerShouldPlay;
    const initializingVideoId = this.initializingPlayerVideoId;
    const initializingStartSeconds = this.initializingPlayerStartSeconds ?? 0;
    const initializingShouldPlay = this.initializingPlayerShouldPlay;
    this.pendingPlayerVideoId = null;
    this.pendingPlayerStartSeconds = null;
    this.pendingPlayerShouldPlay = false;
    if (
      pendingVideoId &&
      (
        pendingVideoId !== initializingVideoId ||
        pendingStartSeconds !== initializingStartSeconds ||
        shouldPlay !== initializingShouldPlay
      )
    ) {
      this.playerEmbedError.set(false);
      if (shouldPlay) {
        event.target.loadVideoById?.(pendingVideoId, pendingStartSeconds);
      } else {
        event.target.cueVideoById?.(pendingVideoId, pendingStartSeconds);
      }
      this.playerDuration.set(Math.max(0, Math.floor(event.target.getDuration())));
      this.playerCurrentTime.set(0);
    }
    this.startPlayerProgressTracking();
  }

  private onPlayerStateChange(event: YouTubePlayerStateChangeEvent): void {
    this.playerDuration.set(Math.max(0, Math.floor(this.player?.getDuration() ?? 0)));
    this.playerCurrentTime.set(Math.max(0, this.player?.getCurrentTime() ?? 0));
    this.clampSelectedTimeToDuration();

    if (typeof window === 'undefined' || !window.YT) {
      return;
    }

    if (event.data === window.YT.PlayerState.ENDED) {
      const nextIndex = this.activeQueueIndex() + 1;
      if (nextIndex < this.videoQueue().length) {
        this.switchQueueItem(nextIndex, true);
      }
    }
  }

  // The cued video cannot play (most often the owner disabled embedding). Surface a
  // clear state instead of a silent dead frame; it clears when the next video is
  // cued. See onError wiring above and syncPlayerSource.
  private onPlayerError(event: YouTubePlayerErrorEvent): void {
    this.playerEmbedError.set(true);
    this.logger.error('YouTube player reported an error code.', event.data);
  }

  private startPlayerProgressTracking(): void {
    if (this.playerProgressFrame !== null) {
      window.cancelAnimationFrame(this.playerProgressFrame);
      this.playerProgressFrame = null;
    }
    if (this.playerProgressTimer !== null) {
      window.clearInterval(this.playerProgressTimer);
      this.playerProgressTimer = null;
    }
    if (typeof window === 'undefined') {
      return;
    }

    const tick = (): void => {
      if (!this.player) {
        return;
      }
      this.playerDuration.set(Math.max(0, Math.floor(this.player.getDuration())));
      this.playerCurrentTime.set(Math.max(0, this.player.getCurrentTime()));
      this.playerProgressFrame = window.requestAnimationFrame(tick);
    };

    this.playerProgressFrame = window.requestAnimationFrame(tick);
  }

  private stopPlayerProgressTracking(): void {
    if (this.playerProgressFrame !== null) {
      window.cancelAnimationFrame(this.playerProgressFrame);
      this.playerProgressFrame = null;
    }
    if (this.playerProgressTimer !== null) {
      window.clearInterval(this.playerProgressTimer);
      this.playerProgressTimer = null;
    }
    this.playerReady = false;
  }

  // `play` is true for an explicit user switch (arrow/chip): load and start the new
  // clip so the change is unmistakable. On first/auto sync it stays false and just
  // cues a paused thumbnail.
  private syncPlayerSource(play = false): void {
    const videoUrl = this.activeVideoUrl();
    const videoId = this.activeVideoId();
    if (!videoId) {
      return;
    }

    if (!toYouTubeEmbed(videoUrl, { startSec: this.activeVideoStartSeconds() ?? 0 })) {
      return;
    }

    if (!this.player || !this.playerReady) {
      const startSeconds = this.activeVideoStartSeconds() ?? 0;
      this.pendingPlayerVideoId = videoId;
      this.pendingPlayerStartSeconds = startSeconds;
      this.pendingPlayerShouldPlay = play;
      if (!this.player) {
        void this.initializePlayer();
      }
      return;
    }

    if (this.playerEmbedError()) {
      void this.rebuildPlayerForActiveSource(play);
      return;
    }

    this.pendingPlayerVideoId = null;
    this.pendingPlayerStartSeconds = null;
    this.pendingPlayerShouldPlay = false;
    this.playerEmbedError.set(false);
    if (play) {
      this.player.loadVideoById?.(videoId, this.activeVideoStartSeconds() ?? 0);
    } else {
      this.player.cueVideoById?.(videoId, this.activeVideoStartSeconds() ?? 0);
    }
    this.playerDuration.set(Math.max(0, Math.floor(this.player.getDuration())));
    this.playerCurrentTime.set(0);
  }

  private async rebuildPlayerForActiveSource(play = false): Promise<void> {
    const videoUrl = this.activeVideoUrl();
    const videoId = this.activeVideoId();
    if (!videoId) {
      return;
    }

    const startSeconds = this.activeVideoStartSeconds() ?? 0;
    if (!toYouTubeEmbed(videoUrl, { startSec: startSeconds })) {
      return;
    }

    this.pendingPlayerVideoId = videoId;
    this.pendingPlayerStartSeconds = startSeconds;
    this.pendingPlayerShouldPlay = play;
    this.stopPlayerProgressTracking();
    this.player?.destroy?.();
    this.player = null;
    this.playerDuration.set(0);
    this.playerCurrentTime.set(0);
    this.playerEmbedError.set(false);
    await this.initializePlayer();
  }

  private switchQueueItem(index: number, play: boolean, rememberHistory = true): void {
    if (index < 0 || index >= this.videoQueue().length) {
      return;
    }

    const currentIndex = this.activeQueueIndex();
    if (rememberHistory && currentIndex !== index) {
      this.queueHistory.update((history) => [...history, currentIndex].slice(-25));
    }

    this.activeQueueIndex.set(index);
    this.syncPlayerSource(play);
  }

  private pruneQueueHistory(removedIndex: number): void {
    this.queueHistory.update((history) =>
      history
        .filter((index) => index !== removedIndex)
        .map((index) => (index > removedIndex ? index - 1 : index)),
    );
  }

  private togglePlayerPlayback(): void {
    if (!this.player || !this.playerReady) {
      return;
    }

    if (window.YT && this.player.getPlayerState() === window.YT.PlayerState.PLAYING) {
      this.player.pauseVideo?.();
      return;
    }

    this.player.playVideo?.();
  }

  private buildYouTubeThumbnailUrl(videoId: string | null): string {
    return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';
  }

  private buildQueueSourceLabel(url: string): string {
    const videoId = extractYouTubeId(url) ?? 'unknown';
    const startSeconds = extractYouTubeStartSeconds(url) ?? 0;
    return `Video ${videoId} · ${this.formatClockValue(startSeconds)}`;
  }

  private buildQueueSourceUrl(url: string): string {
    const videoId = extractYouTubeId(url);
    if (!videoId) {
      return url;
    }

    const startSeconds = extractYouTubeStartSeconds(url) ?? 0;
    return `https://youtu.be/${videoId}${startSeconds > 0 ? `?t=${startSeconds}s` : ''}`;
  }

  protected seekTimeline(event: MouseEvent): void {
    const track = event.currentTarget as HTMLElement | null;
    if (!track || !this.player || !this.playerReady) {
      return;
    }

    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }

    const percent = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    this.seekToSeconds(this.playerDuration() * percent);
  }

  protected seekToSeconds(seconds: number, event?: MouseEvent): void {
    event?.stopPropagation();
    if (!this.player || !this.playerReady) {
      return;
    }

    const duration = this.playerDuration();
    const targetSeconds = duration > 0 ? Math.min(Math.max(0, seconds), duration) : Math.max(0, seconds);
    this.player.seekTo?.(targetSeconds, true);
    this.playerCurrentTime.set(targetSeconds);
  }

  protected handleTimelineKeydown(event: KeyboardEvent): void {
    if (!this.player || !this.playerReady) {
      return;
    }

    const duration = this.playerDuration();
    const currentTime = this.playerCurrentTime();
    const step = Math.max(5, Math.round(duration / 60) || 5);

    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.seekToSeconds(currentTime - step);
      return;
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.seekToSeconds(currentTime + step);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      this.seekToSeconds(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      this.seekToSeconds(duration);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.togglePlayerPlayback();
    }
  }

  protected onActivityEditBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeActivityEditor();
    }
  }

  protected timelineMarkerColor(action: string, outcome: string): string {
    const normalizedAction = action.trim().toLowerCase();
    const tone = this.activityTone(outcome);
    if (normalizedAction === 'shot') {
      return tone === 'success' ? '#49c16a' : tone === 'warning' ? '#f6bd1f' : '#eb5757';
    }
    if (normalizedAction === 'dribble') {
      return tone === 'success' ? '#7dd3fc' : tone === 'warning' ? '#475569' : '#334155';
    }
    if (normalizedAction === 'pass') {
      return tone === 'success' ? '#38bdf8' : tone === 'warning' ? '#eab308' : '#fb7185';
    }
    if (normalizedAction === 'foul') {
      return '#ef4444';
    }
    return tone === 'success' ? '#4ade80' : tone === 'warning' ? '#f59e0b' : '#dc2626';
  }

  private buildTimelineMarkers(): readonly {
    readonly id: string;
    readonly minute: string;
    readonly seconds: number;
    readonly position: number;
    readonly action: string;
    readonly outcome: string;
    readonly color: string;
  }[] {
    const duration = this.playerDuration();
    if (duration <= 0) {
      return [];
    }

    return [...this.activityEntries()]
      .map((entry) => {
        const seconds = this.parseClockValue(entry.minute);
        if (seconds === null) {
          return null;
        }
        return {
          id: entry.id,
          minute: entry.minute,
          seconds,
          position: Math.min(100, Math.max(0, (seconds / duration) * 100)),
          action: entry.action,
          outcome: entry.outcome,
          color: this.timelineMarkerColor(entry.action, entry.outcome),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .sort((left, right) => left.seconds - right.seconds);
  }

  private buildTimelineClipSegments(): readonly {
    readonly id: string;
    readonly left: number;
    readonly width: number;
    readonly color: string;
  }[] {
    const duration = this.playerDuration();
    if (duration <= 0) {
      return [];
    }

    const segments: {
      id: string;
      left: number;
      width: number;
      color: string;
    }[] = [];

    this.clipEntries().forEach((clip) => {
      const [startRaw, endRaw] = clip.range.split(' - ');
      const startSeconds = this.parseClockValue(startRaw ?? '');
      const endSeconds = this.parseClockValue(endRaw ?? '');
      if (startSeconds === null || endSeconds === null || endSeconds <= startSeconds) {
        return;
      }

      const left = Math.min(100, Math.max(0, (startSeconds / duration) * 100));
      const right = Math.min(100, Math.max(left, (endSeconds / duration) * 100));
      segments.push({
        id: `${clip.id}-segment`,
        left,
        width: Math.max(0, right - left),
        color: this.clipTimelineSegmentColor(clip),
      });
    });

    return segments.sort((left, right) => left.left - right.left);
  }

  private parseClockValue(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    if (/^\d+$/.test(trimmed)) {
      if (trimmed.length <= 2) {
        return Number.parseInt(trimmed, 10);
      }

      const minutes = Number.parseInt(trimmed.slice(0, -2), 10);
      const seconds = Number.parseInt(trimmed.slice(-2), 10);
      if (Number.isNaN(minutes) || Number.isNaN(seconds) || seconds < 0 || seconds >= 60 || minutes < 0) {
        return null;
      }
      return minutes * 60 + seconds;
    }

    const parts = trimmed.split(':');
    if (parts.length !== 2) {
      return null;
    }

    const minutes = Number.parseInt(parts[0] ?? '', 10);
    const seconds = Number.parseInt(parts[1] ?? '', 10);
    if (Number.isNaN(minutes) || Number.isNaN(seconds) || seconds < 0 || seconds >= 60 || minutes < 0) {
      return null;
    }

    return minutes * 60 + seconds;
  }

  private formatClockValue(totalSeconds: number): string {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  private formatClockInput(value: string, maxSeconds: number | null = null): string {
    const digits = value.replace(/\D/g, '').slice(-4);
    if (digits.length === 0) {
      return '';
    }

    let totalSeconds: number;
    if (digits.length <= 2) {
      totalSeconds = Number.parseInt(digits, 10);
    } else {
      const minutes = Number.parseInt(digits.slice(0, -2), 10);
      const seconds = Number.parseInt(digits.slice(-2), 10);
      totalSeconds = minutes * 60 + seconds;
    }

    if (!Number.isFinite(totalSeconds) || Number.isNaN(totalSeconds) || totalSeconds < 0) {
      return '';
    }

    const clampedSeconds = maxSeconds !== null ? Math.min(totalSeconds, Math.max(0, Math.floor(maxSeconds))) : totalSeconds;
    return this.formatClockValue(clampedSeconds);
  }

  private normalizeClockDraft(value: string): string {
    return value.replace(/\D/g, '').slice(-4);
  }
}
