import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeamBoardView } from '../../services/match-console-state.service';
import { TeamBoardComponent } from './team-board.component';

describe('TeamBoardComponent', () => {
  let fixture: ComponentFixture<TeamBoardComponent>;
  let component: TeamBoardComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TeamBoardComponent],
    });

    fixture = TestBed.createComponent(TeamBoardComponent);
    component = fixture.componentInstance;
  });

  it('should count only active players on the field and ready players on the bench', () => {
    const board: TeamBoardView = {
      side: 'home',
      crestText: 'AR',
      sideLabel: 'Home',
      clubName: 'Arsenal FC',
      score: 0,
      opponentScore: 0,
      roster: [],
      cards: [],
      substitutions: [],
      fieldPlayers: [
        {
          id: 'p1',
          jerseyNumber: 1,
          displayName: 'Player One',
          position: 'Goalkeeper',
          status: 'active',
          yellowCards: 0,
        },
        {
          id: 'p2',
          jerseyNumber: 2,
          displayName: 'Player Two',
          position: 'Defender',
          status: 'sent_off',
          yellowCards: 0,
        },
      ],
      benchPlayers: [
        {
          id: 'p3',
          jerseyNumber: 3,
          displayName: 'Player Three',
          position: 'Midfielder',
          status: 'active',
          yellowCards: 0,
        },
        {
          id: 'p4',
          jerseyNumber: 4,
          displayName: 'Player Four',
          position: 'Forward',
          status: 'subbed_out',
          yellowCards: 0,
        },
      ],
      stats: [],
    };

    fixture.componentRef.setInput('board', board);
    fixture.detectChanges();

    expect(component.fieldCount()).toBe(1);
    expect(component.readySubCount()).toBe(1);
  });
});
