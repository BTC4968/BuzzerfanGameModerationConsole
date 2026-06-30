export interface ArenaBackground {
  id: string;
  name: string;
  value: string;
}

export interface ArenaTeam {
  id: string;
  name: string;
  logo: string;
}

export interface ArenaLeague {
  id: string;
  name: string;
  logo: string;
}

export const ARENA_MOCK_DATA = {
  backgrounds: [
    { id: 'stadium-1', name: 'Elite Stadium', value: 'url(https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=1920)' },
    { id: 'dark-grad', name: 'Dark Gradient', value: 'linear-gradient(135deg, #1e2121, #111212)' },
    { id: 'blue-grad', name: 'Buzzer Blue', value: 'linear-gradient(135deg, #0033ff, #001a80)' },
    { id: 'gold-grad', name: 'Premium Gold', value: 'linear-gradient(135deg, #ffb414, #b37e00)' },
  ] as ArenaBackground[],

  teams: [
    { id: 'team-1', name: 'Al Nasr SC', logo: 'https://www.thesportsdb.com/images/media/team/badge/z3h5k01614704044.png' },
    { id: 'team-2', name: 'Al Wasl SC', logo: 'https://www.thesportsdb.com/images/media/team/badge/vquxqw1421442124.png' },
    { id: 'team-3', name: 'Shabab Al Ahli', logo: 'https://www.thesportsdb.com/images/media/team/badge/y6m66i1532857038.png' },
    { id: 'team-4', name: 'Al Ain FC', logo: 'https://www.thesportsdb.com/images/media/team/badge/vptpxv1421441865.png' },
    { id: 'team-5', name: 'Al Jazira Club', logo: 'https://www.thesportsdb.com/images/media/team/badge/6stzcl1532857121.png' },
    { id: 'team-6', name: 'Sharjah FC', logo: 'https://www.thesportsdb.com/images/media/team/badge/m06uoz1532856943.png' },
    { id: 'team-7', name: 'Ajman Club', logo: 'https://www.thesportsdb.com/images/media/team/badge/r3500e1532857313.png' },
    { id: 'team-8', name: 'Al Wahda FC', logo: 'https://www.thesportsdb.com/images/media/team/badge/7aen171532856860.png' },
  ] as ArenaTeam[],

  leagues: [
    { id: 'league-1', name: 'ADNOC Pro League', logo: 'https://www.thesportsdb.com/images/media/league/badge/v6v99q1614703954.png' },
    { id: 'league-2', name: 'UAE President Cup', logo: 'https://www.thesportsdb.com/images/media/league/badge/vptpxv1421441865.png' }, // Using Al Ain as placeholder if cup logo missing
    { id: 'league-3', name: 'FIFA World Cup', logo: 'https://www.thesportsdb.com/images/media/league/badge/9v6v9q1614703954.png' },
    { id: 'league-4', name: 'AFC Champions League', logo: 'https://www.thesportsdb.com/images/media/league/badge/4v6v9q1614703954.png' },
  ] as ArenaLeague[],

  divisions: [
    'Pro Division',
    'Elite Division',
    'Under-21 League',
    'Amateur League',
    'Youth Cup'
  ],

  timezones: [
    'GST (Gulf Standard Time)',
    'CET (Central European Time)',
    'EET (Eastern European Time)',
    'GMT (Greenwich Mean Time)',
    'UTC (Coordinated Universal Time)'
  ],

  defaultMatch: {
    eventName: 'ADNOC PRO LEAGUE MATCHDAY',
    date: '2026-05-15',
    timezone: 'GST (Gulf Standard Time)',
    time: '20:30',
    bodyText: 'LIVE BROADCAST ON BUZZER ARENA TV & SOCIAL CHANNELS',
  }
};
