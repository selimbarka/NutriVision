import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'chat' },
  {
    path: 'chat',
    loadComponent: () => import('./features/chat/chat.component').then((m) => m.ChatComponent),
    title: 'NutriVision · Conversation',
  },
  {
    path: 'chat/:id',
    loadComponent: () => import('./features/chat/chat.component').then((m) => m.ChatComponent),
    title: 'NutriVision · Conversation',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'NutriVision · Dashboard & Suivi',
  },
  { path: '**', redirectTo: 'chat' },
];
