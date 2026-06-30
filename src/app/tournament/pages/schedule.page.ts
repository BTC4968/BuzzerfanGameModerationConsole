import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { CdkDragMove, DragDropModule } from '@angular/cdk/drag-drop';
import { ElementRef, QueryList, ViewChildren } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { AuthService } from '../../auth/auth.service';
import { LoggerService } from '../../common/services/logger.service';
import { Game } from '../../game-mapper/models/game.model';
import { OrganisationApi } from '../../organisation/services/organisation-api.service';
import { I18nService } from '../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { Staff } from '../../organisation/models/staff.model';
import {
  SchedulingApiService,
  SchedulingAssignmentInput,
  SchedulingRuleContract,
  SchedulingRulesResponse,
  SchedulingValidationRequest,
  SchedulingValidationResponse,
} from '../services/scheduling-api.service';
import { TournamentMatch } from '../services/tournament-api.models';
import { TournamentService } from '../services/tournament.service';

interface ScheduleVenue {
  readonly id: string;
  readonly name: string;
  readonly location: string;
}

interface ScheduleReferee {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}

interface ScheduleDay {
  readonly key: string;
  readonly label: string;
  readonly date: Date;
}

interface WeekSlot {
  readonly key: string;
  readonly dayLabel: string;
  readonly timeLabel: string;
  readonly slotIso: string;
}

interface ScheduleAssignment {
  readonly venueId: string;
  readonly scheduledAt: string;
  readonly refereeId: string | null;
}

interface CellData {
  readonly venueId: string;
  readonly slotIso: string;
}

interface ConflictResult {
  readonly message: string;
  readonly cellKey: string | null;
}

const SLOT_TIMES = ['09:00', '12:00', '15:00', '18:00'] as const;
const MATCH_DURATION_MINUTES = 90;
const VENUE_BUFFER_MINUTES = 30;
const FALLBACK_REFEREES: readonly ScheduleReferee[] = [
  { id: 'ref-001', name: 'Jordan Pike', role: 'Match official' },
  { id: 'ref-002', name: 'Noah Vale', role: 'Match official' },
  { id: 'ref-003', name: 'Maya Brooks', role: 'Match official' },
  { id: 'ref-004', name: 'Levi Stone', role: 'Match official' },
];

@Component({
  selector: 'app-tournament-schedule-page',
  standalone: true,
  imports: [DragDropModule, TranslatePipe],
  templateUrl: './schedule.page.html',
  styleUrl: './schedule.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TournamentSchedulePage implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly logger = inject(LoggerService);
  private readonly orgApi = inject(OrganisationApi);
  private readonly schedulingApi = inject(SchedulingApiService);
  private readonly tournament = inject(TournamentService);

  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly currentTournament = this.tournament.currentTournament;
  protected readonly currentTournamentId = this.tournament.currentTournamentId;
  protected readonly matches = this.tournament.allMatches;
  protected readonly loading = signal(true);
  protected readonly savingMatchId = signal<string | null>(null);
  protected readonly statusMessage = signal<string | null>(null);
  protected readonly warningMessage = signal<string | null>(null);
  protected readonly warningCellKey = signal<string | null>(null);
  protected readonly draftAssignments = signal<Record<string, ScheduleAssignment>>({});
  protected readonly schedulingRules = signal<readonly SchedulingRuleContract[]>([]);
  protected readonly schedulingDefaults = signal<SchedulingRulesResponse['defaults'] | null>(null);
  protected readonly venues = signal<readonly ScheduleVenue[]>([]);
  protected readonly referees = signal<readonly ScheduleReferee[]>([]);
  protected readonly selectedDate = signal(new Date());
  protected readonly activeDraggedMatch = signal<TournamentMatch | null>(null);
  protected readonly activeDropCellKey = signal<string | null>(null);
  protected readonly weekDays = computed(() => buildWeeklyDays(this.selectedDate()));
  protected readonly weekTimes = SLOT_TIMES;
  protected readonly weekSlots = computed(() => buildWeeklySlots(this.weekDays(), this.weekTimes));
  protected readonly gridTemplateColumns = computed(() => `240px repeat(${this.weekSlots().length}, 160px)`);
  @ViewChildren('weekSlot') private weekSlotElements!: QueryList<ElementRef<HTMLElement>>;

  protected readonly hasTournament = computed(() => this.currentTournament() !== null);
  protected readonly unassignedMatches = computed(() =>
    this.matches().filter((match) => this.resolvePlacement(match) === null),
  );
  protected readonly scheduledMatches = computed(() =>
    this.matches().filter((match) => this.resolvePlacement(match) !== null),
  );
  protected readonly scheduledCount = computed(() => this.scheduledMatches().length);
  protected readonly unassignedCount = computed(() => this.unassignedMatches().length);
  protected readonly matchCount = computed(() => this.matches().length);
  protected readonly venueCount = computed(() => this.venues().length);
  protected readonly refereeCount = computed(() => this.referees().length);
  protected readonly groupLabels = computed(() => buildGroupLabelMap(this.tournament.groups()));
  protected readonly hasGrid = computed(() => this.venues().length > 0 && this.weekSlots().length > 0);
  protected readonly weekRangeLabel = computed(() => formatWeekRange(this.weekDays()));
  protected readonly stats = computed(() => [
    { label: this.msg('tournament.schedule.scheduledCount'), value: this.scheduledCount() },
    { label: this.msg('tournament.schedule.unassignedCount'), value: this.unassignedCount() },
    { label: this.msg('tournament.schedule.venues'), value: this.venueCount() },
    { label: this.msg('tournament.schedule.referees'), value: this.refereeCount() },
  ]);
  protected readonly gridMap = computed(() => {
    const map = new Map<string, TournamentMatch>();
    for (const match of this.matches()) {
      const placement = this.resolvePlacement(match);
      if (placement) {
        map.set(this.cellKey(placement.venueId, placement.scheduledAt), match);
      }
    }
    return map;
  });

  private warningTimer: ReturnType<typeof setTimeout> | null = null;
  private statusTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loadContext();
    this.loadSchedulingRules();
  }

  ngOnDestroy(): void {
    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }

    if (this.statusTimer) {
      clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }
  }

  protected matchForCell(venueId: string, slotIso: string): TournamentMatch | null {
    return this.gridMap().get(this.cellKey(venueId, slotIso)) ?? null;
  }

  protected cellKey(venueId: string, slotIso: string): string {
    return `${venueId}::${slotIso}`;
  }

  protected venueLabel(venue: ScheduleVenue): string {
    return venue.location ? `${venue.name} · ${venue.location}` : venue.name;
  }

  protected matchLabel(match: TournamentMatch): string {
    const home = this.tournament.resolveClubName(match.homeTeamName ?? match.homeTeamId);
    const away = this.tournament.resolveClubName(match.awayTeamName ?? match.awayTeamId);
    return match.awayTeamId ? `${home} vs ${away}` : home;
  }

  protected matchHomeLabel(match: TournamentMatch): string {
    return this.tournament.resolveClubName(match.homeTeamName ?? match.homeTeamId);
  }

  protected matchAwayLabel(match: TournamentMatch): string {
    return this.tournament.resolveClubName(match.awayTeamName ?? match.awayTeamId ?? 'TBD');
  }

  protected matchStageLabel(match: TournamentMatch): string {
    if (match.stage === 'group') {
      return match.groupId ? this.groupLabels().get(match.groupId) ?? 'Group match' : 'Group match';
    }

    return match.stage.replaceAll('_', ' ');
  }

  protected matchStageShortLabel(match: TournamentMatch): string {
    return match.stage
      .split('_')
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  protected refereeName(match: TournamentMatch): string {
    const placement = this.resolvePlacement(match);
    if (!placement?.refereeId) {
      return 'No referee assigned';
    }

    return this.referees().find((referee) => referee.id === placement.refereeId)?.name ?? placement.refereeId;
  }

  protected isCellDropTarget(venueId: string, slotIso: string): boolean {
    return this.activeDropCellKey() === this.cellKey(venueId, slotIso);
  }

  protected canShowDropHint(venueId: string, slotIso: string): boolean {
    const match = this.activeDraggedMatch();
    if (!match || !this.isAdmin()) {
      return false;
    }

    return this.validatePlacement(match, venueId, slotIso) === null;
  }

  protected slotIsoFor(day: ScheduleDay, timeLabel: string): string {
    return withTime(day.date, timeLabel).toISOString();
  }

  protected slotHeaderLabel(slot: WeekSlot): string {
    return slot.dayLabel;
  }

  protected slotHeaderTime(slot: WeekSlot): string {
    return slot.timeLabel;
  }

  protected canEnterCell = (drag: { data: unknown }, drop: { data: CellData }): boolean => {
    if (!this.isAdmin()) {
      return false;
    }

    const match = drag.data as TournamentMatch | undefined;
    if (!match) {
      return false;
    }

    return this.validatePlacement(match, drop.data.venueId, drop.data.slotIso) === null;
  };

  protected onDragStarted(match: TournamentMatch): void {
    this.activeDraggedMatch.set(match);
  }

  protected onDragMoved(event: CdkDragMove<TournamentMatch>): void {
    const match = this.activeDraggedMatch();
    if (!match || !this.isAdmin()) {
      return;
    }

    const nearestCell = this.findNearestAvailableCell(match, event.pointerPosition.x, event.pointerPosition.y);
    this.activeDropCellKey.set(nearestCell ? this.cellKey(nearestCell.venueId, nearestCell.slotIso) : null);
  }

  protected onDragEnded(): void {
    const match = this.activeDraggedMatch();
    const activeCellKey = this.activeDropCellKey();
    this.activeDraggedMatch.set(null);
    this.activeDropCellKey.set(null);

    if (!match || !activeCellKey || !this.isAdmin()) {
      return;
    }

    const cell = this.parseCellKey(activeCellKey);
    if (!cell) {
      return;
    }

    this.scheduleMatchIntoCell(match, cell);
  }

  protected selectPreviousWeek(): void {
    this.selectedDate.update((current) => addDays(current, -7));
  }

  protected selectNextWeek(): void {
    this.selectedDate.update((current) => addDays(current, 7));
  }

  protected selectToday(): void {
    this.selectedDate.set(new Date());
  }

  private loadContext(): void {
    this.loading.set(true);
    this.orgApi.getOrganisation$().pipe(
      switchMap((org) =>
        forkJoin({
          arenas: this.orgApi.listArenas$(org.id).pipe(catchError(() => of([] as readonly Game[]))),
          staff: this.orgApi.listStaff$(org.id).pipe(catchError(() => of([] as readonly Staff[]))),
        }),
      ),
      catchError((err: unknown) => {
        this.logger.error('Failed to load tournament schedule context.', err);
        this.venues.set([]);
        this.referees.set(FALLBACK_REFEREES);
        this.loading.set(false);
        return of(null);
      }),
    ).subscribe({
      next: (result) => {
        if (result) {
          this.venues.set(result.arenas.map((arena) => this.toVenue(arena)));
          this.referees.set(this.toReferees(result.staff));
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private loadSchedulingRules(): void {
    this.schedulingApi.getRules$().pipe(
      catchError((err: unknown) => {
        this.logger.error('Failed to load scheduling rules.', err);
        return of(null);
      }),
    ).subscribe((rules) => {
      if (!rules) {
        return;
      }

      this.schedulingDefaults.set(rules.defaults);
      this.schedulingRules.set(rules.rules);
    });
  }

  private toVenue(arena: Game): ScheduleVenue {
    return {
      id: arena.id,
      name: arena.title,
      location: arena.venueName ?? arena.venueLocation ?? 'Venue',
    };
  }

  private toReferees(staff: readonly Staff[]): readonly ScheduleReferee[] {
    const officialStaff = staff.filter((member) => member.category === 'operations_administration');
    const pool = officialStaff.length > 0 ? officialStaff : staff;
    if (pool.length === 0) {
      return FALLBACK_REFEREES;
    }

    return pool.map((member) => ({
      id: member.id,
      name: member.name,
      role: member.roleTitle,
    }));
  }

  private buildValidationRequest(match: TournamentMatch, assignment: ScheduleAssignment): SchedulingValidationRequest {
    const proposedAssignments: SchedulingAssignmentInput[] = [];

    for (const other of this.matches()) {
      const placement = other.id === match.id ? assignment : this.resolvePlacement(other);
      if (!placement) {
        continue;
      }

      proposedAssignments.push({
        matchId: other.id,
        homeTeamId: other.homeTeamId,
        awayTeamId: other.awayTeamId,
        venueId: placement.venueId,
        refereeId: placement.refereeId,
        start: normalizeIsoInstant(placement.scheduledAt),
        end: addMinutes(placement.scheduledAt, MATCH_DURATION_MINUTES).toISOString(),
      });
    }

    return { assignments: proposedAssignments };
  }

  private persistAssignment$(
    match: TournamentMatch,
    assignment: ScheduleAssignment,
    cellKey: string,
  ): Observable<boolean> {
    if (!assignment.refereeId) {
      this.showWarning(this.msg('tournament.schedule.blockedNoReferee'), cellKey);
      return of(false);
    }

    return this.tournament.saveMatchSchedule$(match.id, {
      scheduledAt: assignment.scheduledAt,
      venueId: assignment.venueId,
      refereeId: assignment.refereeId,
    }).pipe(
      map(() => true),
      catchError((err: unknown) => {
        this.logger.error('Failed to save the match schedule.', err);
        this.showWarning(this.extractErrorMessage(err) ?? this.msg('tournament.schedule.blockedConflict'), cellKey);
        return of(false);
      }),
    );
  }

  private scheduleProposedAssignment$(match: TournamentMatch, assignment: ScheduleAssignment): Observable<boolean> {
    const validationRequest = this.buildValidationRequest(match, assignment);
    const cellKey = this.cellKey(assignment.venueId, assignment.scheduledAt);

    return this.schedulingApi.validate$(validationRequest).pipe(
      catchError((err: unknown) => {
        this.logger.warn('Scheduling validation endpoint unavailable; continuing with local validation.', err);
        return of(null);
      }),
      switchMap((validation) => {
        if (validation && !validation.valid) {
          this.showBackendViolations(validation);
          return of(false);
        }

        return this.persistAssignment$(match, assignment, cellKey);
      }),
    );
  }

  private resolvePlacement(match: TournamentMatch): ScheduleAssignment | null {
    const draft = this.draftAssignments()[match.id];
    if (draft) {
      return {
        ...draft,
        scheduledAt: normalizeIsoInstant(draft.scheduledAt),
      };
    }

    if (!match.scheduledAt || !match.venueId) {
      return null;
    }

    return {
      venueId: match.venueId,
      scheduledAt: normalizeIsoInstant(match.scheduledAt),
      refereeId: match.refereeId,
    };
  }

  private validatePlacement(match: TournamentMatch, venueId: string, slotIso: string): ConflictResult | null {
    const candidateStart = new Date(slotIso);
    if (Number.isNaN(candidateStart.getTime())) {
      return { message: this.msg('tournament.schedule.blockedConflict'), cellKey: this.cellKey(venueId, slotIso) };
    }
    const candidateEnd = addMinutes(candidateStart, MATCH_DURATION_MINUTES);
    const candidateDayKey = formatUtcDateKey(candidateStart);

    const conflicts = this.matches()
      .filter((other) => other.id !== match.id)
      .map((other) => ({ match: other, placement: this.resolvePlacement(other) }))
      .filter((entry): entry is { match: TournamentMatch; placement: ScheduleAssignment } => entry.placement !== null);

    const occupied = conflicts.find(
      (entry) =>
        entry.placement.venueId === venueId &&
        normalizeIsoInstant(entry.placement.scheduledAt) === normalizeIsoInstant(slotIso),
    );
    if (occupied) {
      return {
        message: this.msg('tournament.schedule.blockedConflict'),
        cellKey: this.cellKey(venueId, slotIso),
      };
    }

    const venueClash = conflicts.find(
      (entry) =>
        entry.placement.venueId === venueId &&
        Math.max(
          new Date(entry.placement.scheduledAt).getTime() - candidateEnd.getTime(),
          candidateStart.getTime() - addMinutes(entry.placement.scheduledAt, MATCH_DURATION_MINUTES).getTime(),
        ) < VENUE_BUFFER_MINUTES * 60000,
    );
    if (venueClash) {
      return {
        message: this.msg('tournament.schedule.blockedConflict'),
        cellKey: this.cellKey(venueId, slotIso),
      };
    }

    const teamClash = conflicts.find((entry) => {
      if (formatUtcDateKey(new Date(entry.placement.scheduledAt)) !== candidateDayKey) {
        return false;
      }

      return teamsOverlap(match, entry.match);
    });
    if (teamClash) {
      return {
        message: this.msg('tournament.schedule.blockedConflict'),
        cellKey: this.cellKey(venueId, slotIso),
      };
    }

    const referee = this.chooseReferee(match, slotIso);
    if (!referee) {
      return {
        message: this.msg('tournament.schedule.blockedNoReferee'),
        cellKey: this.cellKey(venueId, slotIso),
      };
    }

    const refereeClash = conflicts.find((entry) => {
      if (entry.placement.refereeId !== referee) {
        return false;
      }

      const otherStart = new Date(entry.placement.scheduledAt);
      const otherEnd = addMinutes(otherStart, MATCH_DURATION_MINUTES);
      return otherStart < candidateEnd && candidateStart < otherEnd;
    });
    if (refereeClash) {
      return {
        message: this.msg('tournament.schedule.blockedConflict'),
        cellKey: this.cellKey(venueId, slotIso),
      };
    }

    return null;
  }

  private chooseReferee(match: TournamentMatch, slotIso: string): string | null {
    if (Number.isNaN(new Date(slotIso).getTime())) {
      return null;
    }
    const candidateStart = new Date(slotIso);
    const candidateEnd = addMinutes(candidateStart, MATCH_DURATION_MINUTES);

    const conflicts = this.matches()
      .filter((other) => other.id !== match.id)
      .map((other) => ({ match: other, placement: this.resolvePlacement(other) }))
      .filter((entry): entry is { match: TournamentMatch; placement: ScheduleAssignment } => entry.placement !== null);

    for (const referee of this.referees()) {
      const refereeBusy = conflicts.some((entry) => {
        if (entry.placement.refereeId !== referee.id) {
          return false;
        }

        const otherStart = new Date(entry.placement.scheduledAt);
        const otherEnd = addMinutes(otherStart, MATCH_DURATION_MINUTES);
        return otherStart < candidateEnd && candidateStart < otherEnd;
      });

      if (!refereeBusy) {
        return referee.id;
      }
    }

    return null;
  }

  private scheduleMatchIntoCell(match: TournamentMatch, cell: CellData): void {
    const conflict = this.validatePlacement(match, cell.venueId, cell.slotIso);
    if (conflict) {
      this.showWarning(conflict.message, conflict.cellKey);
      return;
    }

    const refereeId = this.chooseReferee(match, cell.slotIso);
    if (!refereeId) {
      this.showWarning(this.msg('tournament.schedule.blockedNoReferee'), this.cellKey(cell.venueId, cell.slotIso));
      return;
    }

    const tournamentId = this.currentTournamentId();
    if (!tournamentId) {
      this.showWarning(this.msg('tournament.schedule.blockedMissingTournament'));
      return;
    }

    const assignment: ScheduleAssignment = {
      venueId: cell.venueId,
      scheduledAt: normalizeIsoInstant(cell.slotIso),
      refereeId,
    };

    this.showStatus(this.msg('tournament.schedule.savePending'));
    this.savingMatchId.set(match.id);

    this.scheduleProposedAssignment$(match, assignment).subscribe({
      next: (persisted) => {
        if (!persisted) {
          this.savingMatchId.set(null);
          this.clearStatusMessage();
          return;
        }

        this.draftAssignments.update((drafts) => ({ ...drafts, [match.id]: assignment }));
        this.showStatus(this.msg('tournament.schedule.saved'), 2500);
        this.savingMatchId.set(null);
        this.warningMessage.set(null);
        this.warningCellKey.set(null);
        this.tournament.loadTournament(tournamentId);
      },
      error: (err: unknown) => {
        this.logger.error('Failed to schedule match.', err);
        this.showWarning(this.extractErrorMessage(err) ?? this.msg('tournament.schedule.blockedConflict'), this.cellKey(cell.venueId, cell.slotIso));
        this.savingMatchId.set(null);
        this.clearStatusMessage();
      },
    });
  }

  private findNearestAvailableCell(match: TournamentMatch, x: number, y: number): CellData | null {
    const slots = this.weekSlotElements?.toArray() ?? [];
    let best: { cell: CellData; distance: number } | null = null;

    for (const slotRef of slots) {
      const slotEl = slotRef.nativeElement;
      const venueId = slotEl.dataset['venueId'];
      const slotIso = slotEl.dataset['slotIso'];
      if (!venueId || !slotIso) {
        continue;
      }

      if (this.validatePlacement(match, venueId, slotIso) !== null) {
        continue;
      }

      const rect = slotEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distance = Math.hypot(x - centerX, y - centerY);

      if (!best || distance < best.distance) {
        best = {
          cell: { venueId, slotIso },
          distance,
        };
      }
    }

    return best?.cell ?? null;
  }

  private showWarning(message: string, cellKey: string | null = null): void {
    this.warningMessage.set(message);
    this.warningCellKey.set(cellKey);

    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
    }

    this.warningTimer = setTimeout(() => {
      this.warningMessage.set(null);
      this.warningCellKey.set(null);
      this.warningTimer = null;
    }, 3500);
  }

  private showStatus(message: string, autoClearMs: number | null = null): void {
    this.statusMessage.set(message);

    if (this.statusTimer) {
      clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }

    if (autoClearMs === null) {
      return;
    }

    this.statusTimer = setTimeout(() => {
      this.clearStatusMessage();
    }, autoClearMs);
  }

  private clearStatusMessage(): void {
    this.statusMessage.set(null);

    if (this.statusTimer) {
      clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }
  }

  private showBackendViolations(validation: SchedulingValidationResponse): void {
    if (validation.violations.length === 0) {
      this.showWarning(this.msg('tournament.schedule.blockedConflict'));
      return;
    }

    const message = validation.violations.map((violation) => violation.message).join(' ');
    this.showWarning(message);
  }

  private extractErrorMessage(err: unknown): string | null {
    if (err instanceof Error) {
      return err.message;
    }

    if (typeof err === 'object' && err !== null) {
      const shaped = err as { error?: unknown; message?: unknown };
      if (typeof shaped.message === 'string') {
        return shaped.message;
      }
      if (typeof shaped.error === 'string') {
        return shaped.error;
      }
    }

    return null;
  }

  private msg(key: string): string {
    return this.i18n.translate(key);
  }

  private parseCellKey(cellKey: string): CellData | null {
    const separator = cellKey.indexOf('::');
    if (separator < 0) {
      return null;
    }

    return {
      venueId: cellKey.slice(0, separator),
      slotIso: cellKey.slice(separator + 2),
    };
  }
}

function buildWeeklyDays(reference: Date): readonly ScheduleDay[] {
  const start = startOfWeek(reference);
  const days: ScheduleDay[] = [];

  for (let day = 0; day < 7; day += 1) {
    const dayDate = addDays(start, day);
    days.push({
      key: formatLocalDateKey(dayDate),
      label: dayDate.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      date: dayDate,
    });
  }

  return days;
}

function buildWeeklySlots(days: readonly ScheduleDay[], timeLabels: readonly string[]): readonly WeekSlot[] {
  const slots: WeekSlot[] = [];

  for (const day of days) {
    for (const timeLabel of timeLabels) {
      slots.push({
        key: `${day.key}::${timeLabel}`,
        dayLabel: day.label,
        timeLabel,
        slotIso: withTime(day.date, timeLabel).toISOString(),
      });
    }
  }

  return slots;
}

function formatWeekRange(days: readonly ScheduleDay[]): string {
  if (days.length === 0) {
    return 'No dates';
  }

  const first = days[0].date;
  const last = days[days.length - 1].date;
  const sameMonth = first.getMonth() === last.getMonth();
  const sameYear = first.getFullYear() === last.getFullYear();

  const firstLabel = first.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  const lastLabel = last.toLocaleDateString(undefined, {
    month: sameMonth ? undefined : 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  });

  return `${firstLabel} - ${lastLabel}`;
}

function buildGroupLabelMap(groups: readonly { readonly groupId?: string; readonly name: string }[]): Map<string, string> {
  const labels = new Map<string, string>();

  groups.forEach((group, index) => {
    if (!group.groupId) {
      return;
    }

    labels.set(group.groupId, `Group ${toAlphabeticLabel(index)}`);
  });

  return labels;
}

function toAlphabeticLabel(index: number): string {
  let value = index;
  let label = '';

  do {
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);

  return label;
}

function startOfWeek(reference: Date): Date {
  const date = new Date(reference);
  date.setHours(0, 0, 0, 0);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return date;
}

function addDays(reference: Date, days: number): Date {
  const date = new Date(reference);
  date.setDate(date.getDate() + days);
  return date;
}

function withTime(reference: Date, timeLabel: string): Date {
  const [hours, minutes] = timeLabel.split(':').map((part) => Number(part));
  const date = new Date(reference);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeIsoInstant(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function addMinutes(reference: Date | string, minutes: number): Date {
  const date = new Date(reference);
  date.setMinutes(date.getMinutes() + minutes);
  return date;
}

function formatUtcDateKey(reference: Date): string {
  return reference.toISOString().slice(0, 10);
}

function teamsOverlap(first: TournamentMatch, second: TournamentMatch): boolean {
  const firstTeams = [first.homeTeamId, first.awayTeamId].filter((team): team is string => Boolean(team));
  const secondTeams = [second.homeTeamId, second.awayTeamId].filter((team): team is string => Boolean(team));
  return firstTeams.some((team) => secondTeams.includes(team));
}
