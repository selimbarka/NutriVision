import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Itadaki · Dashboard',
  },
  {
    path: 'scanner',
    loadComponent: () => import('./features/scanner/scanner.component').then((m) => m.ScannerComponent),
    title: 'Itadaki · Scanner',
  },
  {
    path: 'history',
    loadComponent: () => import('./features/history/history.component').then((m) => m.HistoryComponent),
    title: 'Itadaki · Historique',
  },
  {
    path: 'meals/:id',
    loadComponent: () => import('./features/meal-detail/meal-detail.component').then((m) => m.MealDetailComponent),
    title: 'Itadaki · Détail du repas',
  },
  {
    path: 'coach',
    loadComponent: () => import('./features/coach/coach.component').then((m) => m.CoachComponent),
    title: 'Itadaki · Coach Cuisine',
  },
  { path: '**', redirectTo: 'dashboard' },
];
