import { Routes } from '@angular/router';
import { AuthEntryComponent } from './auth/auth-entry/auth-entry.component';
import { EnrollComponent } from './auth/enroll/enroll.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { Component } from '@angular/core';
import { authGuard } from './core/guards/auth.guard';
import { flowGuard } from './core/guards/flow.guard';

@Component({
  standalone: true,
  template: `
    <div style="padding: 24px; color: white; background: #111827; min-height: 100vh;">
      <h1>Top 3</h1>
      <p>Pantalla en construcción.</p>
    </div>
  `,
})
class Top3PlaceholderComponent {}

@Component({
  standalone: true,
  template: `
    <div style="padding: 24px; color: white; background: #111827; min-height: 100vh;">
      <h1>Grupos</h1>
      <p>Pantalla en construcción.</p>
    </div>
  `,
})
class GroupsPlaceholderComponent {}

@Component({
  standalone: true,
  template: `
    <div style="padding: 24px; color: white; background: #111827; min-height: 100vh;">
      <h1>Knockout</h1>
      <p>Pantalla en construcción.</p>
    </div>
  `,
})
class KnockoutPlaceholderComponent {}

export const routes: Routes = [
  {
    path: '',
    component: AuthEntryComponent,
  },
  {
    path: 'enroll',
    component: EnrollComponent,
  },
    {
    path: 'top-3',
    canActivate: [authGuard, flowGuard],
    loadComponent: () =>
      import('./pages/top3/top3-page.component').then(
        (m) => m.Top3PageComponent,
      ),
  },
    {
    path: 'groups',
    canActivate: [authGuard, flowGuard],
    loadComponent: () =>
      import('./pages/group-stage-page/group-stage-page.component').then(
        (m) => m.GroupStagePageComponent,
      ),
  },
  {
    path: 'knockout',
    canActivate: [authGuard, flowGuard],
    loadComponent: () =>
      import('./pages/knockout/knockout-page.component').then(
        (m) => m.KnockoutPageComponent,
      ),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard, flowGuard],
    component: DashboardComponent,
  },
];