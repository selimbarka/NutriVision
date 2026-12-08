import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Analyse } from '../models/analyse.model';
import { PhotoHistorique } from '../models/photo-historique.model';

@Injectable({ providedIn: 'root' })
export class PhotoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api';

  /** Envoie une photo et renvoie son analyse nutritionnelle. */
  uploadPhoto(file: File): Observable<Analyse> {
    const formData = new FormData();
    // Le nom de la part doit correspondre à @RequestPart("image") côté Spring.
    // Pas de Content-Type manuel : le navigateur ajoute le boundary multipart.
    formData.append('image', file, file.name);
    return this.http.post<Analyse>(`${this.apiUrl}/photos`, formData);
  }

  /** Relance l'analyse avec une indication de l'utilisateur. */
  corrigerAnalyse(id: number, indication: string): Observable<Analyse> {
    return this.http.post<Analyse>(`${this.apiUrl}/analyses/${id}/correction`, { indication });
  }

  /** Photos envoyées, chacune avec ses analyses. */
  getHistorique(): Observable<PhotoHistorique[]> {
    return this.http.get<PhotoHistorique[]>(`${this.apiUrl}/historique`);
  }
}
