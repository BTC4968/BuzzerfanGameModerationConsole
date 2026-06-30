import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';

import { AuthService } from '../../auth/auth.service';
import { KpiTileComponent } from '../../sports/shared/kpi-tile/kpi-tile.component';
import { DropdownComponent, DropdownOption } from '../../shared/components/dropdown/dropdown.component';
import { I18nService } from '../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';
import { MatchResultSummary, TournamentEventType, TournamentService } from '../services/tournament.service';

interface MatchGoalValue {
  readonly minute: string;
  readonly scorer: string;
  readonly assist: string;
  readonly club: string;
}

interface MatchCardValue {
  readonly minute: string;
  readonly player: string;
  readonly club: string;
  readonly cardType: 'yellow' | 'red';
}

interface MatchSaveValue {
  readonly minute: string;
  readonly keeper: string;
  readonly club: string;
  readonly detail: string;
}

interface MatchEntryValue {
  readonly homeClubId: string;
  readonly awayClubId: string;
  readonly homeScore: number;
  readonly awayScore: number;
  readonly goals: readonly MatchGoalValue[];
  readonly cards: readonly MatchCardValue[];
  readonly saves: readonly MatchSaveValue[];
}

type GoalGroup = FormGroup<{
  minute: FormControl<string>;
  scorer: FormControl<string>;
  assist: FormControl<string>;
  club: FormControl<string>;
}>;

type CardGroup = FormGroup<{
  minute: FormControl<string>;
  player: FormControl<string>;
  club: FormControl<string>;
  cardType: FormControl<'yellow' | 'red'>;
}>;

type SaveGroup = FormGroup<{
  minute: FormControl<string>;
  keeper: FormControl<string>;
  club: FormControl<string>;
  detail: FormControl<string>;
}>;

interface MatchFormControls {
  homeClubId: FormControl<string>;
  awayClubId: FormControl<string>;
  homeScore: FormControl<number>;
  awayScore: FormControl<number>;
  goals: FormArray<GoalGroup>;
  cards: FormArray<CardGroup>;
  saves: FormArray<SaveGroup>;
}

interface PreviewItem {
  readonly id: string;
  readonly kind: TournamentEventType;
  readonly minute: string;
  readonly title: string;
  readonly detail: string;
}

const sameTeamsValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const homeClubId = (control.get('homeClubId')?.value ?? '').trim();
  const awayClubId = (control.get('awayClubId')?.value ?? '').trim();
  return homeClubId.length > 0 && awayClubId.length > 0 && homeClubId === awayClubId ? { sameTeams: true } : null;
};

@Component({
  selector: 'app-match-entry-page',
  standalone: true,
  imports: [ReactiveFormsModule, KpiTileComponent, TranslatePipe, DropdownComponent],
  templateUrl: './match-entry.page.html',
  styleUrls: ['../tournament-page.scss', './match-entry.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchEntryPage {
  private readonly auth = inject(AuthService);
  private readonly tournament = inject(TournamentService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly i18n = inject(I18nService);

  protected readonly matchClubs = this.tournament.matchClubOptions;
  protected readonly isAdmin = this.auth.isAdmin;

  protected readonly clubOptions = computed<DropdownOption[]>(() =>
    this.matchClubs().map((club) => ({ value: club.id, label: club.name })),
  );
  protected readonly cardTypeOptions = computed<DropdownOption[]>(() => {
    this.i18n.currentLang();
    return [
      { value: 'yellow', label: this.i18n.translate('tournament.entry.yellow') },
      { value: 'red', label: this.i18n.translate('tournament.entry.red') },
    ];
  });
  protected readonly matchForm = this.buildForm();
  protected readonly goalRows = this.matchForm.controls.goals;
  protected readonly cardRows = this.matchForm.controls.cards;
  protected readonly saveRows = this.matchForm.controls.saves;
  protected readonly isSaving = this.tournament.isSavingResult;
  protected readonly statusMessage = this.tournament.statusMessage;
  protected readonly saveLabel = this.tournament.saveLabel;

  protected readonly formValue = toSignal(
    this.matchForm.valueChanges as unknown as Observable<MatchEntryValue>,
    { initialValue: this.matchForm.getRawValue() as MatchEntryValue },
  );
  protected readonly formStatus = toSignal(this.matchForm.statusChanges, { initialValue: this.matchForm.status });

  protected readonly canSave = computed(() => this.formStatus() === 'VALID' && !this.isSaving() && this.isAdmin());
  protected readonly goalCount = computed(() => this.formValue().goals.length);
  protected readonly cardCount = computed(() => this.formValue().cards.length);
  protected readonly saveCount = computed(() => this.formValue().saves.length);
  protected readonly eventCount = computed(() => this.goalCount() + this.cardCount() + this.saveCount());
  protected readonly scoreLine = computed(() => {
    const value = this.formValue();
    return `${this.tournament.resolveClubName(value.homeClubId)} ${value.homeScore} - ${value.awayScore} ${this.tournament.resolveClubName(value.awayClubId)}`;
  });
  protected readonly previewFeed = computed(() => this.buildPreviewFeed(this.formValue()));

  private readonly seedMatchTeamsEffect = effect(() => {
    const clubs = this.matchClubs();
    if (clubs.length < 2) {
      return;
    }

    const current = this.matchForm.getRawValue();
    if (!current.homeClubId) {
      this.matchForm.controls.homeClubId.setValue(clubs[0].id, { emitEvent: false });
    }

    const homeClubId = this.matchForm.controls.homeClubId.value;
    const awayClub = clubs.find((club) => club.id !== homeClubId) ?? clubs[1];
    if (!current.awayClubId || current.awayClubId === homeClubId) {
      this.matchForm.controls.awayClubId.setValue(awayClub.id, { emitEvent: false });
    }
  });

  private readonly clearStatusOnEdit = effect(() => {
    this.formValue();
    this.tournament.clearMatchStatus();
  });

  protected addGoal(): void {
    if (!this.isAdmin()) {
      return;
    }
    this.goalRows.push(this.createGoalGroup({ club: this.matchForm.controls.homeClubId.value }));
  }

  protected removeGoal(index: number): void {
    if (!this.isAdmin()) {
      return;
    }
    this.goalRows.removeAt(index);
  }

  protected addCard(): void {
    if (!this.isAdmin()) {
      return;
    }
    this.cardRows.push(this.createCardGroup({ club: this.matchForm.controls.homeClubId.value }));
  }

  protected removeCard(index: number): void {
    if (!this.isAdmin()) {
      return;
    }
    this.cardRows.removeAt(index);
  }

  protected addSave(): void {
    if (!this.isAdmin()) {
      return;
    }
    this.saveRows.push(this.createSaveGroup({ club: this.matchForm.controls.homeClubId.value }));
  }

  protected removeSave(index: number): void {
    if (!this.isAdmin()) {
      return;
    }
    this.saveRows.removeAt(index);
  }

  protected playersForClub(clubName: string): readonly string[] {
    return this.tournament.getPlayersForClub(clubName);
  }

  protected playerOptions(clubName: string): DropdownOption[] {
    return this.playersForClub(clubName).map((player) => ({ value: player, label: player }));
  }

  protected assistOptions(clubName: string): DropdownOption[] {
    return [
      { value: '', label: this.i18n.translate('tournament.entry.noAssist') },
      ...this.playerOptions(clubName),
    ];
  }

  protected saveResult(): void {
    if (!this.isAdmin()) {
      return;
    }
    this.matchForm.markAllAsTouched();

    if (this.matchForm.invalid) {
      return;
    }

    const value = this.formValue() as MatchEntryValue;
    const matchId = this.resolveMatchId(value.homeClubId, value.awayClubId);
    if (!matchId) {
      this.matchForm.setErrors({ missingMatch: true });
      return;
    }

    const summary: MatchResultSummary = {
      matchId,
      homeClubId: value.homeClubId,
      awayClubId: value.awayClubId,
      homeScore: value.homeScore,
      awayScore: value.awayScore,
      eventCount: this.eventCount(),
    };

    this.tournament.saveResult(summary);
  }

  protected clearStatus(): void {
    this.tournament.clearMatchStatus();
  }

  protected previewKindLabel(kind: TournamentEventType): string {
    return this.tournament.eventTypeLabelMap[kind];
  }

  protected scoreError(name: 'homeScore' | 'awayScore'): string | null {
    const control = this.matchForm.controls[name];
    if (!control.invalid || !(control.dirty || control.touched || this.matchForm.touched)) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Score is required.';
    }

    if (control.hasError('min')) {
      return 'Score cannot be negative.';
    }

    return 'Enter a valid score.';
  }

  protected trackMinute(value: string): string {
    return value || '—';
  }

  private buildForm(): FormGroup<MatchFormControls> {
    return this.fb.group(
      {
        homeClubId: this.fb.control('', { validators: [Validators.required] }),
        awayClubId: this.fb.control('', { validators: [Validators.required] }),
        homeScore: this.fb.control(0, { validators: [Validators.required, Validators.min(0)] }),
        awayScore: this.fb.control(0, { validators: [Validators.required, Validators.min(0)] }),
        goals: this.fb.array([this.createGoalGroup()]),
        cards: this.fb.array([this.createCardGroup()]),
        saves: this.fb.array([this.createSaveGroup()]),
      },
      { validators: [sameTeamsValidator] },
    ) as FormGroup<MatchFormControls>;
  }

  private createGoalGroup(goal: Partial<MatchGoalValue> = {}): GoalGroup {
    return this.fb.group(
      {
        minute: this.fb.control(goal.minute ?? ''),
        scorer: this.fb.control(goal.scorer ?? ''),
        assist: this.fb.control(goal.assist ?? ''),
        club: this.fb.control(goal.club ?? ''),
      },
    ) as GoalGroup;
  }

  private createCardGroup(card: Partial<MatchCardValue> = {}): CardGroup {
    return this.fb.group(
      {
        minute: this.fb.control(card.minute ?? ''),
        player: this.fb.control(card.player ?? ''),
        club: this.fb.control(card.club ?? ''),
        cardType: this.fb.control(card.cardType ?? 'yellow'),
      },
    ) as CardGroup;
  }

  private createSaveGroup(save: Partial<MatchSaveValue> = {}): SaveGroup {
    return this.fb.group(
      {
        minute: this.fb.control(save.minute ?? ''),
        keeper: this.fb.control(save.keeper ?? ''),
        club: this.fb.control(save.club ?? ''),
        detail: this.fb.control(save.detail ?? ''),
      },
    ) as SaveGroup;
  }

  private buildPreviewFeed(value: MatchEntryValue): readonly PreviewItem[] {
    const latestGoals = [...value.goals].reverse().map((goal, index) => ({
      id: `goal-${index}-${goal.minute}`,
      kind: 'goal' as const,
      minute: this.trackMinute(goal.minute),
      title: `${goal.scorer || 'Unnamed scorer'} scored`,
      detail: `Assist: ${goal.assist.trim() || 'Not recorded'} · ${this.tournament.resolveClubName(goal.club)}`,
    }));

    const latestCards = [...value.cards].reverse().map((card, index) => ({
      id: `card-${index}-${card.minute}`,
      kind: 'card' as const,
      minute: this.trackMinute(card.minute),
      title: `${card.player || 'Unnamed player'} received a ${card.cardType} card`,
      detail: this.tournament.resolveClubName(card.club),
    }));

    const latestSaves = [...value.saves].reverse().map((save, index) => ({
      id: `save-${index}-${save.minute}`,
      kind: 'save' as const,
      minute: this.trackMinute(save.minute),
      title: `${save.keeper || 'Unnamed keeper'} made a save`,
      detail: `${this.tournament.resolveClubName(save.club)} · ${save.detail}`,
    }));

    return [...latestGoals, ...latestCards, ...latestSaves].slice(0, 6);
  }

  private resolveMatchId(homeClubId: string, awayClubId: string): string | null {
    const exact = this.tournament
      .matches()
      .find((match) => match.homeClubId === homeClubId && match.awayClubId === awayClubId);
    if (exact?.id) {
      return exact.id;
    }

    const reverse = this.tournament
      .matches()
      .find((match) => match.homeClubId === awayClubId && match.awayClubId === homeClubId);
    return reverse?.id ?? null;
  }
}
