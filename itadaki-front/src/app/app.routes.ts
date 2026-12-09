import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'chat' },
  {
    path: 'chat',
    loadComponent: () => import('./features/chat/chat.component').then((m) => m.ChatComponent),
    title: 'Itadaki · Conversation',
  },
  {
    path: 'chat/:id',
    loadComponent: () => import('./features/chat/chat.component').then((m) => m.ChatComponent),
    title: 'Itadaki · Conversation',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Itadaki · Dashboard & Suivi',
  },
  { path: 'scanner', redirectTo: 'chat' },
  { path: 'coach', redirectTo: 'chat' },
  { path: 'history', redirectTo: 'dashboard' },
  { path: 'meals/:id', redirectTo: 'chat/:id' },
  { path: '**', redirectTo: 'chat' },
];
