import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const appRoutes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./modules/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'docentes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./modules/docentes/docentes.component').then(m => m.DocentesComponent)
  },
  {
    path: 'alumnos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./modules/alumnos/alumnos.component').then(m => m.AlumnosComponent)
  },
  {
    path: 'asignaciones',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./modules/asignaciones/asignaciones.component').then(m => m.AsignacionesComponent)
  },

  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
