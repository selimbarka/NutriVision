import { Routes } from '@angular/router';

import { HistoriqueComponent } from './historique/historique.component';
import { UploadComponent } from './upload/upload.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'upload' },
  { path: 'upload', component: UploadComponent, title: 'Itadaki · Analyser' },
  { path: 'historique', component: HistoriqueComponent, title: 'Itadaki · Historique' },
  { path: '**', redirectTo: 'upload' },
];
