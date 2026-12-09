import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Dashboard,
  ManualCorrectionRequest,
  MealAnalysis,
  MealDetail,
  MealSummary,
  Profile,
  RecipeSuggestion,
  UpdateProfileRequest,
} from '../models/itadaki.models';

@Injectable({ providedIn: 'root' })
export class ItadakiApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  analyzeMeal(file: File, hint?: string): Observable<MealDetail> {
    const formData = new FormData();
    formData.append('image', file, file.name);
    if (hint?.trim()) {
      formData.append('hint', hint.trim());
    }
    return this.http.post<MealDetail>(`${this.baseUrl}/meals`, formData);
  }

  listMeals(): Observable<MealSummary[]> {
    return this.http.get<MealSummary[]>(`${this.baseUrl}/meals`);
  }

  getMeal(id: number): Observable<MealDetail> {
    return this.http.get<MealDetail>(`${this.baseUrl}/meals/${id}`);
  }

  deleteMeal(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/meals/${id}`);
  }

  reanalyzeMeal(id: number, feedback: string): Observable<MealAnalysis> {
    return this.http.post<MealAnalysis>(`${this.baseUrl}/meals/${id}/reanalyze`, { feedback });
  }

  correctManually(id: number, payload: ManualCorrectionRequest): Observable<MealAnalysis> {
    return this.http.post<MealAnalysis>(`${this.baseUrl}/meals/${id}/manual-correction`, payload);
  }

  getProfile(): Observable<Profile> {
    return this.http.get<Profile>(`${this.baseUrl}/profile`);
  }

  updateProfile(payload: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<Profile>(`${this.baseUrl}/profile`, payload);
  }

  getDashboard(days = 7): Observable<Dashboard> {
    const params = new HttpParams().set('days', days);
    return this.http.get<Dashboard>(`${this.baseUrl}/dashboard`, { params });
  }

  suggestRecipe(preferences?: string): Observable<RecipeSuggestion> {
    const body = preferences?.trim() ? { preferences: preferences.trim() } : {};
    return this.http.post<RecipeSuggestion>(`${this.baseUrl}/coach/suggest`, body);
  }
}
