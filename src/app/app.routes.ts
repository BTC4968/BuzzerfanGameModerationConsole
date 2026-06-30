import { Routes } from '@angular/router';

import { authGuard, featureGuard, guestGuard, roleGuard } from './auth/auth.guard';
import { LayoutComponent } from './shell/layout/layout.component';

const liveMatchConsole = {
  loadComponent: () =>
    import('./live-match-console/live-match-console.page').then((m) => m.LiveMatchConsolePage),
  data: { title: 'Live Match Console' },
};
const liveMatchConsoleEntry = {
   loadComponent: () =>
       import('./live-match-console/live-match-console-entry.page').then((m) => m.LiveMatchConsoleEntryPage),
  data: { title: 'Live Match Console Setup' },
};

const adminOnlyGuard = roleGuard(['admin']);

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login.page').then((m) => m.LoginPage),
    data: { title: 'Login' },
  },
  {
    path: 'create-account',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./auth/create-account/create-account.page').then((m) => m.CreateAccountPage),
    data: { title: 'Create account' },
  },
  {
    path: 'no-access',
    canActivate: [authGuard],
    loadComponent: () => import('./auth/no-access/no-access.page').then((m) => m.NoAccessPage),
    data: { title: 'No access' },
  },
  {
    path: 'oauth/callback/:platform',
    loadComponent: () =>
      import('./publishing/auth/oauth-callback.component').then((m) => m.OAuthCallbackComponent),
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./shell/home-redirect/home-redirect.component').then((m) => m.HomeRedirectComponent),
      },
      {
        path: 'dashboard',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/dashboard/dashboard.page').then((m) => m.DashboardPage),
        data: { title: 'Dashboard' },
      },
      {
        path: 'users',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./admin/users/users.page').then((m) => m.UsersPage),
        data: { title: 'Users' },
      },
      {
        path: 'registrations',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/registrations/registrations.page').then((m) => m.RegistrationsPage),
        data: { title: 'Registrations' },
      },
      {
        path: 'reporting',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/reporting/reporting.page').then((m) => m.ReportingPage),
        data: { title: 'Reporting' },
      },
      {
        path: 'restricted-devices',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/restricted-devices/restricted-devices.page').then(
            (m) => m.RestrictedDevicesPage,
          ),
        data: { title: 'Restricted Devices' },
      },
      {
        path: 'restricted-words',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/restricted-words/restricted-words.page').then(
            (m) => m.RestrictedWordsPage,
          ),
        data: { title: 'Restricted Words' },
      },
      {
        path: 'verifications',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/verifications/verifications.page').then((m) => m.VerificationsPage),
        data: { title: 'Verifications' },
      },
      {
        path: 'videos',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./admin/videos/videos.page').then((m) => m.VideosPage),
        data: { title: 'Videos' },
      },
      {
        path: 'referrals',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/referrals/referrals.page').then((m) => m.ReferralsPage),
        data: { title: 'Referrals' },
      },
      {
        path: 'sports',
        canActivate: [featureGuard('sports')],
        data: { title: 'Sports' },
        loadComponent: () =>
          import('./sports/sports-layout.component').then((m) => m.SportsLayoutComponent),
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./sports/pages/sports-list/sports-list.page').then(
                (m) => m.SportsListPage,
              ),
          },
          {
            path: ':sportId',
            pathMatch: 'full',
            loadComponent: () =>
              import('./sports/pages/sport-detail/sport-detail.page').then(
                (m) => m.SportDetailPage,
              ),
          },
          {
            path: ':sportId/:bodyId',
            pathMatch: 'full',
            loadComponent: () =>
              import('./sports/pages/body-detail/body-detail.page').then((m) => m.BodyDetailPage),
          },
          {
            path: ':sportId/:bodyId/:orgId',
            pathMatch: 'full',
            loadComponent: () =>
              import('./sports/pages/organisation-detail/organisation-detail.page').then(
                (m) => m.OrganisationDetailPage,
              ),
          },
          {
            path: ':sportId/:bodyId/:orgId/:participantId',
            pathMatch: 'full',
            loadComponent: () =>
              import('./sports/pages/participant-detail/participant-detail.page').then(
                (m) => m.ParticipantDetailPage,
              ),
          },
        ],
      },
      {
        path: 'tournaments',
        canActivate: [featureGuard('tournaments')],
        data: { title: 'Tournament' },
        loadComponent: () =>
          import('./tournament/tournament-shell.component').then((m) => m.TournamentShellComponent),
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'create',
          },
          {
            path: 'create',
            loadComponent: () =>
              import('./tournament/pages/create-tournament.page').then((m) => m.CreateTournamentPage),
            data: { title: 'Create tournament' },
          },
          {
            path: 'schedule',
            loadComponent: () =>
              import('./tournament/pages/schedule.page').then((m) => m.TournamentSchedulePage),
            data: { title: 'Schedule matches' },
          },
          {
            path: 'groups',
            loadComponent: () =>
              import('./tournament/pages/group-stage.page').then((m) => m.GroupStagePage),
            data: { title: 'Group stage' },
          },
          {
            path: 'knockout',
            loadComponent: () =>
              import('./tournament/pages/knockout.page').then((m) => m.KnockoutPage),
            data: { title: 'Knockout stage' },
          },
          {
            path: 'results',
            loadComponent: () =>
              import('./tournament/pages/match-entry.page').then((m) => m.MatchEntryPage),
            data: { title: 'Result entry' },
          },
          {
            path: 'leaders',
            loadComponent: () =>
              import('./tournament/pages/stat-leaders.page').then((m) => m.StatLeadersPage),
            data: { title: 'Stat leaders' },
          },
        ],
      },
      { path: 'live-match-console', canActivate: [featureGuard('live-match-console')], ...liveMatchConsoleEntry },
      { path: 'live-match-console/session', canActivate: [featureGuard('live-match-console')], ...liveMatchConsole },
      {
        path: 'game-mapper',
        canActivate: [featureGuard('game-mapper')],
        loadComponent: () =>
          import('./game-mapper/game-mapper.page').then((m) => m.GameMapperPage),
        data: { title: 'Game Mapper' },
      },
      {
        path: 'detection-lab',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./game-mapper/detection-lab/detection-lab.page').then(
            (m) => m.DetectionLabPage,
          ),
        data: { title: 'Detection Lab' },
      },
      {
        path: 'organisation',
        canActivate: [featureGuard('organisation')],
        loadComponent: () =>
          import('./organisation/organisation.component').then((m) => m.OrganisationComponent),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          {
            path: 'dashboard',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./organisation/pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
            data: { title: 'Dashboard' },
          },
          {
            path: 'squad',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./organisation/pages/squad/squad.page').then((m) => m.SquadPage),
            data: { title: 'Squad' },
          },
          {
            path: 'squad/:userId',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./organisation/pages/player-details/player-details.page').then(
                (m) => m.PlayerDetailsPage,
              ),
            data: { title: 'Player Details' },
          },
          {
            path: 'staff',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./organisation/pages/staff/staff.page').then((m) => m.StaffPage),
            data: { title: 'Staff' },
          },
          {
            path: 'arenas',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./organisation/pages/arenas/arenas.page').then((m) => m.ArenasPage),
            data: { title: 'Arenas' },
          },
          {
            path: 'arenas/:gameId',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./organisation/pages/arena-details/arena-details.page').then(
                (m) => m.ArenaDetailsPage,
              ),
            data: { title: 'Arena Details' },
          },
          {
            path: 'tryouts',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./placeholders/placeholder.component').then((m) => m.PlaceholderComponent),
            data: { title: 'Tryouts' },
          },
          {
            path: 'sponsors',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./placeholders/placeholder.component').then((m) => m.PlaceholderComponent),
            data: { title: 'Sponsor Module' },
          },
          {
            path: 'social-gen',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./placeholders/placeholder.component').then((m) => m.PlaceholderComponent),
            data: { title: 'Social Media Content Generator' },
          },
          {
            path: 'plan-billing',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./placeholders/placeholder.component').then((m) => m.PlaceholderComponent),
            data: { title: 'Plan & Billing' },
          },
          {
            path: 'settings',
            canActivate: [featureGuard('organisation')],
            loadComponent: () =>
              import('./placeholders/placeholder.component').then((m) => m.PlaceholderComponent),
            data: { title: 'Settings' },
          },
        ],
      },
      {
        path: 'payments',
        canActivate: [featureGuard('payments')],
        loadComponent: () =>
          import('./payments/pages/payments/payments.page').then((m) => m.PaymentsPage),
        data: { title: 'Payments' },
      },
      {
        path: 'translations',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/translations/translations.page').then((m) => m.TranslationsPage),
        data: { title: 'Translations' },
      },
      {
        path: 'arena-set',
        canActivate: [featureGuard('arena-set')],
        canDeactivate: [
          (component: import('./publishing/arena-set/arena-set.component').ArenaSetComponent) =>
            component.canDeactivate ? component.canDeactivate() : true,
        ],
        loadComponent: () =>
          import('./publishing/arena-set/arena-set.component').then((m) => m.ArenaSetComponent),
      },
      {
        path: 'publishing',
        canActivate: [featureGuard('publishing')],
        loadComponent: () =>
          import('./publishing/components/publishing-page/publishing-page.component').then(
            (m) => m.PublishingPageComponent,
          ),
      },
      {
        path: 'system-config',
        canActivate: [featureGuard('system-config')],
        loadComponent: () =>
          import('./system-config/pages/system-config-editor/system-config-editor.page').then(
            (m) => m.SystemConfigEditorPage,
          ),
        data: { title: 'System configuration' },
      },
      {
        path: 'config-requests',
        canActivate: [featureGuard('config-requests')],
        loadComponent: () =>
          import('./config-request/pages/config-request-list/config-request-list.page').then(
            (m) => m.ConfigRequestListPage,
          ),
        data: { title: 'Configuration requests' },
      },
      {
        path: 'style-guide',
        canActivate: [featureGuard('style-guide')],
        loadComponent: () =>
          import('./style-guide/style-guide.component').then((m) => m.StyleGuideComponent),
        data: { title: 'Style Guide' },
      },
      {
      path: 'chart-catalogue',
      canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./chart-catalogue/chart-catalogue')
            .then(m => m.ChartCatalogue),
          data: { title: 'Chart Catalogue' },
      },
      {
        path: 'access-control',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./admin/access-control/access-control.page').then((m) => m.AccessControlPage),
        data: { title: 'Access Control' },
      },
      {
        path: '**',
        loadComponent: () =>
          import('./shell/not-found/not-found.component').then((m) => m.NotFoundComponent),
        data: { title: 'Page not found' },
      },
    ],
  },
];
