import { TestBed } from '@angular/core/testing';

  import { MatchSummaryPanelComponent } from './match-summary-panel.component';
  import { MatchSummaryView } from '../../models/match-summary.model';
  import { TeamBoardView, TimelineEventView } from '../../services/match-console-state.service';
  import { Club } from '../../models/club.model';
  import { MatchSide } from '../../models/match-side.type';

  const createClub = (name: string, code: string): Club => ({
    id: code,
    name,
    shortName: code,
    code,
    crestText: code,
    crestUrl: undefined,
    primaryColor: 'var(--color-surface)',
    accentColor: 'var(--color-border)',
    players: [],
  });

  const createBoard = (side: MatchSide, clubName: string, sideLabel: string): TeamBoardView => ({
    side,
    crestText: clubName.slice(0, 3).toUpperCase(),
    sideLabel,
    clubName,
    score: 0,
    opponentScore: 0,
    roster: [],
    cards: [],
    substitutions: [],
    fieldPlayers: [],
    benchPlayers: [],
    stats: [],
  });

  const createSummary = (): MatchSummaryView => ({
    leagueName: 'English Premier League',
    leagueCountry: 'England',
    season: '2025/26',
    minute: 15,
    matchPhaseLabel: '1st half',
    matchStatusLabel: 'LIVE',
    homeClub: createClub('Arsenal FC', 'ARS'),
    awayClub: createClub('Manchester United', 'MUN'),
    homeScore: 1,
    awayScore: 0,
  });

  describe('MatchSummaryPanelComponent', () => {
    it('renders separate substitution rows and card details from event data', async () => {
      await TestBed.configureTestingModule({
        imports: [MatchSummaryPanelComponent],
      }).compileComponents();

      const fixture = TestBed.createComponent(MatchSummaryPanelComponent);
      const component = fixture.componentInstance;

      const events: readonly TimelineEventView[] = [
        {
          id: 'sub-home',
          minute: 11,
          side: 'home',
          sideLabel: 'Home',
          period: '1st half',
          kind: 'substitution',
          title: 'Substitution',
          detail: 'Lisandro Martinez -> Victor Lindelof',
          playerInName: 'Lisandro Martinez',
          playerOutName: 'Victor Lindelof',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'sub-away',
          minute: 11,
          side: 'away',
          sideLabel: 'Away',
          period: '1st half',
          kind: 'substitution',
          title: 'Substitution',
          detail: 'Jurrien Timber -> Gabriel Magalhaes',
          playerInName: 'Jurrien Timber',
          playerOutName: 'Gabriel Magalhaes',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'card-home',
          minute: 15,
          side: 'home',
          sideLabel: 'Home',
          period: '1st half',
          kind: 'card',
          cardType: 'yellow',
          title: 'Yellow Card',
          detail: 'Gabriel Martinelli',
          createdAt: new Date().toISOString(),
        },
      ];

      fixture.componentRef.setInput('summary', createSummary());
      fixture.componentRef.setInput('events', events);
      fixture.componentRef.setInput('homeBoard', createBoard('home', 'Arsenal FC', 'HOME'));
      fixture.componentRef.setInput('awayBoard', createBoard('away', 'Manchester United', 'AWAY'));
      fixture.componentRef.setInput('eventsEnabled', true);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;

      expect(element.querySelectorAll('.match-summary__event-substitution-row--home').length).toBe(2);
      expect(element.querySelectorAll('.match-summary__event-substitution-row--away').length).toBe(2);
      expect(element.querySelectorAll('.match-summary__event-substitution-icon').length).toBe(4);
      expect(element.querySelectorAll('.match-summary__event-badge--side').length).toBe(0);
      expect(element.textContent).toContain('Lisandro Martinez');
      expect(element.textContent).toContain('Victor Lindelof');
      expect(element.textContent).toContain('Jurrien Timber');
      expect(element.textContent).toContain('Gabriel Magalhaes');
      expect(element.textContent).toContain('Yellow Card');
      expect(element.textContent).toContain('Gabriel Martinelli');

      expect(component).toBeTruthy();
    });
  });