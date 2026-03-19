import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./modules/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'docentes',
    loadComponent: () =>
      import('./modules/docentes/docentes.component').then(m => m.DocentesComponent)
  },
  {
    path: 'alumnos',
    loadComponent: () =>
      import('./modules/alumnos/alumnos.component').then(m => m.AlumnosComponent)
  },
  {
    path: 'asignaciones',
    loadComponent: () =>
      import('./modules/asignaciones/asignaciones.component').then(m => m.AsignacionesComponent)
  },

  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
