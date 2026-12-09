import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';

import {
  ActivityLevel,
  Dashboard,
  NutritionGoal,
  Profile,
  Sex,
  UpdateProfileRequest,
} from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';

type DashboardTab = 'overview' | 'gallery' | 'profile';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, BaseChartDirective, SourceBadgeComponent],
  providers: [provideCharts(withDefaultRegisterables())],
  template: `
    <div class="dash-page">
      <header class="dash-header">
        <div>
          <h1>Dashboard & Suivi</h1>
          <p class="muted">Suivi journalier vs objectif TDEE, courbe 7 jours, galerie des repas et profil.</p>
        </div>
        <a class="btn btn-primary" routerLink="/chat">＋ Nouveau scan</a>
      </header>

      <div class="tab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          class="tab-btn"
          [class.active]="activeTab() === 'overview'"
          (click)="activeTab.set('overview')"
        >
          📊 Vue d'ensemble
        </button>
        <button
          type="button"
          role="tab"
          class="tab-btn"
          [class.active]="activeTab() === 'gallery'"
          (click)="activeTab.set('gallery')"
        >
          🖼️ Galerie ({{ workspace.meals().length }})
        </button>
        <button
          type="button"
          role="tab"
          class="tab-btn"
          [class.active]="activeTab() === 'profile'"
          (click)="activeTab.set('profile')"
        >
          ⚙️ Profil & TDEE
        </button>
      </div>

      @if (loading()) {
        <div class="card muted">Chargement du dashboard…</div>
      } @else if (error()) {
        <div class="alert-error" role="alert">{{ error() }}</div>
      } @else {
        @if (activeTab() === 'overview') {
          @if (dashboard(); as d) {
            <div class="stack">
              <section class="kpi-grid">
                <div class="card kpi">
                  <span class="kpi-label">Consommé aujourd'hui</span>
                  <strong class="kpi-val primary">{{ d.consumedCalories | number: '1.0-0' }} kcal</strong>
                  <span class="muted tiny">{{ todayMealCount() }} repas enregistré(s)</span>
                </div>
                <div class="card kpi">
                  <span class="kpi-label">Budget restant</span>
                  <strong class="kpi-val">{{ d.remainingCalories | number: '1.0-0' }} kcal</strong>
                  <span class="muted tiny">Objectif {{ d.targets.targetCalories | number: '1.0-0' }} kcal</span>
                </div>
                <div class="card kpi">
                  <span class="kpi-label">Métabolisme (BMR)</span>
                  <strong class="kpi-val">{{ d.targets.bmr | number: '1.0-0' }} kcal</strong>
                  <span class="muted tiny">Mifflin-St Jeor</span>
                </div>
                <div class="card kpi">
                  <span class="kpi-label">TDEE estimé</span>
                  <strong class="kpi-val">{{ d.targets.tdee | number: '1.0-0' }} kcal</strong>
                  <span class="muted tiny">Dépense totale / jour</span>
                </div>
              </section>

              <section class="card">
                <h2>Jauges du jour</h2>
                <div class="gauges">
                  <div class="gauge">
                    <div class="gauge-top">
                      <span>Calories</span>
                      <strong>{{ d.consumedCalories | number: '1.0-0' }} / {{ d.targets.targetCalories | number: '1.0-0' }} kcal</strong>
                    </div>
                    <div class="bar"><div class="fill kcal" [style.width.%]="pct(d.consumedCalories, d.targets.targetCalories)"></div></div>
                  </div>

                  <div class="gauge">
                    <div class="gauge-top">
                      <span>Glucides</span>
                      <strong>{{ d.consumedCarbsG | number: '1.0-0' }} / {{ d.targets.targetCarbsG | number: '1.0-0' }} g</strong>
                    </div>
                    <div class="bar"><div class="fill carbs" [style.width.%]="pct(d.consumedCarbsG, d.targets.targetCarbsG)"></div></div>
                  </div>

                  <div class="gauge">
                    <div class="gauge-top">
                      <span>Lipides</span>
                      <strong>{{ d.consumedFatG | number: '1.0-0' }} / {{ d.targets.targetFatG | number: '1.0-0' }} g</strong>
                    </div>
                    <div class="bar"><div class="fill fat" [style.width.%]="pct(d.consumedFatG, d.targets.targetFatG)"></div></div>
                  </div>

                  <div class="gauge">
                    <div class="gauge-top">
                      <span>Protéines</span>
                      <strong>{{ d.consumedProteinG | number: '1.0-0' }} / {{ d.targets.targetProteinG | number: '1.0-0' }} g</strong>
                    </div>
                    <div class="bar"><div class="fill protein" [style.width.%]="pct(d.consumedProteinG, d.targets.targetProteinG)"></div></div>
                  </div>
                </div>
              </section>

              <section class="card">
                <h2>Évolution calorique sur 7 jours</h2>
                <div class="chart-wrap">
                  <canvas
                    baseChart
                    [type]="'line'"
                    [data]="chartData()"
                    [options]="chartOptions()"
                  ></canvas>
                </div>
              </section>
            </div>
          }
        }

        @if (activeTab() === 'gallery') {
          <section class="stack">
            <div class="search-bar">
              <input
                type="search"
                [ngModel]="searchQuery()"
                (ngModelChange)="searchQuery.set($event)"
                placeholder="Rechercher un plat dans l'historique…"
              />
            </div>

            @if (filteredMeals().length === 0) {
              <div class="card empty">
                <p class="muted">Aucun repas correspondant.</p>
                <a class="btn btn-primary" routerLink="/chat">Scanner un plat</a>
              </div>
            } @else {
              <div class="gallery-grid">
                @for (meal of filteredMeals(); track meal.id) {
                  @let a = meal.currentAnalysis;
                  <article class="card meal-card">
                    <a class="thumb" [routerLink]="['/chat', meal.id]">
                      <img [src]="meal.imageUrl" [alt]="a?.dishName ?? 'Repas'" loading="lazy" />
                      @if (meal.versionsCount > 1) {
                        <span class="ver-pill">{{ meal.versionsCount }} versions</span>
                      }
                    </a>
                    <div class="meal-body">
                      <div class="meal-meta">
                        <time class="muted tiny">{{ meal.eatenAt | date: 'dd/MM/yyyy · HH:mm' }}</time>
                        @if (a) {
                          <app-source-badge [source]="a.source" />
                        }
                      </div>
                      <a class="meal-name" [routerLink]="['/chat', meal.id]">
                        {{ a?.dishName ?? 'Repas #' + meal.id }}
                      </a>
                      @if (a) {
                        <div class="meal-macros">
                          <strong class="primary">{{ a.calories | number: '1.0-0' }} kcal</strong>
                          <span>G {{ a.carbsG | number: '1.0-0' }}g</span>
                          <span>L {{ a.fatG | number: '1.0-0' }}g</span>
                          <span>P {{ a.proteinG | number: '1.0-0' }}g</span>
                        </div>
                      }
                      <div class="meal-actions">
                        <a class="btn btn-secondary btn-sm" [routerLink]="['/chat', meal.id]">Ouvrir le chat</a>
                        <button
                          type="button"
                          class="btn btn-danger btn-sm"
                          (click)="deleteMeal(meal.id)"
                          [disabled]="deletingId() === meal.id"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  </article>
                }
              </div>
            }
          </section>
        }

        @if (activeTab() === 'profile') {
          <section class="card">
            <h2>Profil nutritionnel & calcul TDEE</h2>
            <p class="muted sub">
              Vos cibles de calories et macronutriments sont calculées automatiquement par l'équation de Mifflin-St Jeor.
            </p>

            <form class="profile-form" (ngSubmit)="saveProfile()">
              <label>
                <span>Nom</span>
                <input type="text" name="name" [(ngModel)]="form.name" required [disabled]="savingProfile()" />
              </label>
              <label>
                <span>Poids (kg)</span>
                <input type="number" name="weightKg" min="20" max="350" step="0.5" [(ngModel)]="form.weightKg" required [disabled]="savingProfile()" />
              </label>
              <label>
                <span>Taille (cm)</span>
                <input type="number" name="heightCm" min="80" max="250" step="1" [(ngModel)]="form.heightCm" required [disabled]="savingProfile()" />
              </label>
              <label>
                <span>Âge</span>
                <input type="number" name="age" min="10" max="120" [(ngModel)]="form.age" required [disabled]="savingProfile()" />
              </label>
              <label>
                <span>Sexe</span>
                <select name="sex" [(ngModel)]="form.sex" [disabled]="savingProfile()">
                  <option value="MALE">Homme</option>
                  <option value="FEMALE">Femme</option>
                </select>
              </label>
              <label>
                <span>Niveau d'activité</span>
                <select name="activityLevel" [(ngModel)]="form.activityLevel" [disabled]="savingProfile()">
                  <option value="SEDENTARY">Sédentaire (×1,2)</option>
                  <option value="LIGHT">Léger (×1,375)</option>
                  <option value="MODERATE">Modéré (×1,55)</option>
                  <option value="ACTIVE">Actif (×1,725)</option>
                  <option value="VERY_ACTIVE">Très actif (×1,9)</option>
                </select>
              </label>
              <label>
                <span>Objectif</span>
                <select name="goal" [(ngModel)]="form.goal" [disabled]="savingProfile()">
                  <option value="LOSE">Perte de poids (-400 kcal)</option>
                  <option value="MAINTAIN">Maintien (0 kcal)</option>
                  <option value="GAIN">Prise de masse (+300 kcal)</option>
                </select>
              </label>

              <div class="form-submit">
                <button type="submit" class="btn btn-primary" [disabled]="savingProfile()">
                  {{ savingProfile() ? 'Recalcul…' : 'Enregistrer et recalculer le TDEE' }}
                </button>
              </div>
            </form>

            @if (profileMessage(); as ok) {
              <p class="alert-success">{{ ok }}</p>
            }
          </section>
        }
      }
    </div>
  `,
  styles: `
    .dash-page {
      max-width: 1020px;
      width: 100%;
      margin: 0 auto;
      padding: 1.75rem 1.25rem 3rem;
      display: grid;
      gap: 1.25rem;
    }
    .dash-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;

      h1 {
        margin: 0;
        font-size: 1.55rem;
        letter-spacing: -0.02em;
      }
      p {
        margin: 0.2rem 0 0;
        font-size: 0.9rem;
      }
    }
    .tab-bar {
      display: flex;
      gap: 0.45rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.65rem;
      overflow-x: auto;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;

      &::-webkit-scrollbar {
        display: none;
      }
    }
    .tab-btn {
      padding: 0.5rem 0.95rem;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      font-size: 0.88rem;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;

      &:hover {
        background: var(--surface-hover);
        color: var(--text);
      }

      &.active {
        background: var(--primary-soft);
        color: var(--primary-text);
        border-color: rgba(34, 197, 94, 0.3);
      }
    }
    .stack {
      display: grid;
      gap: 1.2rem;
    }
    h2 {
      margin: 0 0 1rem;
      font-size: 1.12rem;
    }
    .sub {
      margin: -0.6rem 0 1.2rem;
      font-size: 0.88rem;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.85rem;

      @media (max-width: 760px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .kpi {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      padding: 1rem 1.1rem;
    }
    .kpi-label {
      font-size: 0.76rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
    }
    .kpi-val {
      font-size: 1.4rem;
      font-weight: 700;
    }
    .primary {
      color: var(--primary);
    }
    .tiny {
      font-size: 0.78rem;
    }
    .gauges {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem 1.4rem;

      @media (max-width: 620px) {
        grid-template-columns: 1fr;
      }
    }
    .gauge-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.86rem;
      margin-bottom: 0.4rem;
    }
    .bar {
      height: 9px;
      border-radius: 999px;
      background: var(--surface-hover);
      overflow: hidden;
    }
    .fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.3s ease;

      &.kcal {
        background: var(--primary);
      }
      &.carbs {
        background: var(--carbs);
      }
      &.fat {
        background: var(--fat);
      }
      &.protein {
        background: var(--protein);
      }
    }
    .chart-wrap {
      height: 290px;
      position: relative;
    }
    .search-bar input {
      width: 100%;
      max-width: 420px;
      padding: 0.65rem 0.9rem;
      border-radius: 11px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
      gap: 1.1rem;
    }
    .meal-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .thumb {
      position: relative;
      display: block;
      aspect-ratio: 16 / 10;
      background: var(--surface-subtle);
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
    }
    .ver-pill {
      position: absolute;
      top: 0.6rem;
      right: 0.6rem;
      padding: 0.18rem 0.55rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      background: rgba(11, 13, 16, 0.78);
      color: #fff;
    }
    .meal-body {
      padding: 0.9rem 1rem 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      flex: 1;
    }
    .meal-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
    }
    .meal-name {
      font-weight: 700;
      font-size: 1rem;

      &:hover {
        color: var(--primary);
      }
    }
    .meal-macros {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      font-size: 0.84rem;
      color: var(--text-muted);
    }
    .meal-actions {
      margin-top: auto;
      padding-top: 0.45rem;
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .btn-sm {
      padding: 0.4rem 0.75rem;
      font-size: 0.8rem;
    }
    .empty {
      text-align: center;
      padding: 2.5rem;
    }
    .profile-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 0.9rem;

      label {
        display: grid;
        gap: 0.3rem;
        font-size: 0.84rem;
        font-weight: 600;
      }

      input,
      select {
        padding: 0.58rem 0.75rem;
        border-radius: 9px;
        border: 1px solid var(--border-strong);
        background: var(--bg);
        font-weight: 400;
      }
    }
    .form-submit {
      grid-column: 1 / -1;
      padding-top: 0.35rem;
    }

    @media (max-width: 640px) {
      .dash-page {
        padding: 1rem 0.8rem max(2rem, env(safe-area-inset-bottom));
        gap: 1rem;
      }
      .dash-header h1 {
        font-size: 1.3rem;
      }
      .tab-bar {
        gap: 0.3rem;
      }
      .tab-btn {
        padding: 0.42rem 0.62rem;
        font-size: 0.78rem;
      }
      .kpi-val {
        font-size: 1.2rem;
      }
      .chart-wrap {
        height: 230px;
      }
      .search-bar input {
        max-width: 100%;
        font-size: 16px;
      }
      .gallery-grid {
        grid-template-columns: 1fr;
      }
      .profile-form input,
      .profile-form select {
        font-size: 16px;
      }
      .form-submit .btn {
        width: 100%;
      }
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);
  private readonly themeService = inject(ThemeService);
  readonly workspace = inject(WorkspaceStateService);

  readonly activeTab = signal<DashboardTab>('overview');
  readonly dashboard = signal<Dashboard | null>(null);
  readonly profile = signal<Profile | null>(null);
  readonly loading = signal(true);
  readonly savingProfile = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  readonly profileMessage = signal<string | null>(null);

  readonly searchQuery = signal('');

  form: UpdateProfileRequest = {
    name: 'Utilisateur Itadaki',
    weightKg: 70,
    heightCm: 175,
    age: 25,
    sex: 'MALE' as Sex,
    activityLevel: 'MODERATE' as ActivityLevel,
    goal: 'MAINTAIN' as NutritionGoal,
  };

  readonly todayMealCount = computed(() => {
    const h = this.dashboard()?.history;
    return h && h.length > 0 ? h[h.length - 1].mealCount : 0;
  });

  readonly filteredMeals = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.workspace.meals();
    if (!q) return list;
    return list.filter((m) => (m.currentAnalysis?.dishName ?? '').toLowerCase().includes(q));
  });

  readonly chartOptions = computed<ChartConfiguration<'line'>['options']>(() => {
    const dark = this.themeService.theme() === 'dark';
    const tickColor = dark ? '#94a3b8' : '#5c6d61';
    const gridColor = dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,32,24,0.08)';
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: { color: tickColor },
        },
      },
      scales: {
        x: {
          ticks: { color: tickColor },
          grid: { color: gridColor },
        },
        y: {
          beginAtZero: true,
          ticks: { color: tickColor },
          grid: { color: gridColor },
          title: { display: true, text: 'kcal', color: tickColor },
        },
      },
    };
  });

  readonly chartData = computed<ChartConfiguration<'line'>['data']>(() => {
    const d = this.dashboard();
    if (!d) return { labels: [], datasets: [] };
    const labels = d.history.map((pt) => {
      const [, month, day] = pt.date.split('-');
      return `${day}/${month}`;
    });
    return {
      labels,
      datasets: [
        {
          label: 'Calories consommées (kcal)',
          data: d.history.map((pt) => pt.calories),
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34, 197, 94, 0.16)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#22c55e',
        },
        {
          label: 'Objectif TDEE (kcal)',
          data: d.history.map(() => d.targets.targetCalories),
          borderColor: '#f59e0b',
          borderDash: [6, 6],
          fill: false,
          pointRadius: 0,
        },
      ],
    };
  });

  ngOnInit(): void {
    this.loadData();
    this.workspace.refreshMeals();
  }

  private loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.getDashboard(7).subscribe({
      next: (dash) => {
        this.dashboard.set(dash);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(formatHttpError(err));
      },
    });

    this.api.getProfile().subscribe({
      next: (prof) => {
        this.profile.set(prof);
        this.form = {
          name: prof.name,
          weightKg: prof.weightKg,
          heightCm: prof.heightCm,
          age: prof.age,
          sex: prof.sex,
          activityLevel: prof.activityLevel,
          goal: prof.goal,
        };
      },
    });
  }

  saveProfile(): void {
    if (this.savingProfile()) return;
    this.savingProfile.set(true);
    this.profileMessage.set(null);

    this.api.updateProfile(this.form).subscribe({
      next: (updated) => {
        this.profile.set(updated);
        this.savingProfile.set(false);
        this.profileMessage.set(
          `Profil mis à jour : nouvel objectif ${Math.round(updated.targets.targetCalories)} kcal/jour.`,
        );
        this.api.getDashboard(7).subscribe((dash) => this.dashboard.set(dash));
        this.workspace.refreshBudget();
      },
      error: (err: HttpErrorResponse) => {
        this.savingProfile.set(false);
        this.error.set(formatHttpError(err));
      },
    });
  }

  deleteMeal(id: number): void {
    if (!confirm('Supprimer définitivement ce repas et son image ?')) return;
    this.deletingId.set(id);
    this.api.deleteMeal(id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.workspace.removeMeal(id);
        this.api.getDashboard(7).subscribe((dash) => this.dashboard.set(dash));
      },
      error: (err: HttpErrorResponse) => {
        this.deletingId.set(null);
        this.error.set(formatHttpError(err));
      },
    });
  }

  pct(consumed: number, target: number): number {
    if (target <= 0) return 0;
    return Math.min(100, Math.round((consumed / target) * 100));
  }
}
