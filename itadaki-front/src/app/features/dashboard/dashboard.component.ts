import { DecimalPipe } from '@angular/common';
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
import { formatHttpError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink, BaseChartDirective],
  providers: [provideCharts(withDefaultRegisterables())],
  template: `
    <div class="dash-stack">
      <section class="header-row">
        <div>
          <h2>Tableau de bord</h2>
          <p class="muted">Suivi journalier vs objectif TDEE (Mifflin-St Jeor) et évolution sur 7 jours.</p>
        </div>
        <div class="header-actions">
          <a class="btn btn-primary" routerLink="/scanner">+ Scanner un plat</a>
          <a class="btn btn-secondary" routerLink="/coach">Coach Cuisine</a>
        </div>
      </section>

      @if (loading()) {
        <div class="card muted">Chargement du dashboard…</div>
      } @else if (error()) {
        <div class="alert-error" role="alert">{{ error() }}</div>
      } @else {
        @if (dashboard(); as d) {
        <section class="card">
          <div class="section-head">
            <div>
              <h3>Aujourd'hui</h3>
              <p class="muted">
                Objectif : <strong>{{ d.targets.targetCalories | number: '1.0-0' }} kcal</strong>
                (BMR {{ d.targets.bmr | number: '1.0-0' }} · TDEE {{ d.targets.tdee | number: '1.0-0' }})
              </p>
            </div>
            <div class="remaining-pill">
              Reste : <strong>{{ d.remainingCalories | number: '1.0-0' }} kcal</strong>
            </div>
          </div>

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
          <h3>Évolution calorique sur 7 jours</h3>
          <div class="chart-wrap">
            <canvas
              baseChart
              [type]="'line'"
              [data]="chartData()"
              [options]="chartOptions"
            ></canvas>
          </div>
        </section>

        @if (profile(); as p) {
          <section class="card">
            <div class="section-head">
              <div>
                <h3>Profil & Objectif TDEE</h3>
                <p class="muted">Modifiez vos paramètres pour recalculer automatiquement vos cibles journalières.</p>
              </div>
            </div>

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

              <div class="profile-submit">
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
      }
    </div>
  `,
  styles: `
    .dash-stack {
      display: grid;
      gap: 1.4rem;
    }
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;

      h2 {
        margin: 0;
        font-size: 1.45rem;
      }
      p {
        margin: 0.25rem 0 0;
        font-size: 0.92rem;
      }
    }
    .header-actions {
      display: flex;
      gap: 0.6rem;
      flex-wrap: wrap;
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1.1rem;

      h3 {
        margin: 0;
        font-size: 1.15rem;
      }
      p {
        margin: 0.2rem 0 0;
        font-size: 0.88rem;
      }
    }
    h3 {
      margin: 0 0 1rem;
      font-size: 1.15rem;
    }
    .remaining-pill {
      padding: 0.45rem 0.9rem;
      border-radius: 999px;
      background: var(--primary-soft);
      color: var(--primary);
      font-size: 0.9rem;
    }
    .gauges {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem 1.4rem;

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }
    .gauge-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.88rem;
      margin-bottom: 0.4rem;
    }
    .bar {
      height: 10px;
      border-radius: 999px;
      background: #e7eee8;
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
        background: #0284c7;
      }
      &.fat {
        background: #d97706;
      }
      &.protein {
        background: #7c3aed;
      }
    }
    .chart-wrap {
      height: 290px;
      position: relative;
    }
    .profile-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 0.9rem;

      label {
        display: grid;
        gap: 0.3rem;
        font-size: 0.85rem;
        font-weight: 600;
      }

      input,
      select {
        padding: 0.55rem 0.75rem;
        border: 1px solid var(--border);
        border-radius: 9px;
        background: #fff;
        font-weight: 400;
      }
    }
    .profile-submit {
      grid-column: 1 / -1;
      padding-top: 0.25rem;
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);

  readonly dashboard = signal<Dashboard | null>(null);
  readonly profile = signal<Profile | null>(null);
  readonly loading = signal(true);
  readonly savingProfile = signal(false);
  readonly error = signal<string | null>(null);
  readonly profileMessage = signal<string | null>(null);

  form: UpdateProfileRequest = {
    name: 'Utilisateur Itadaki',
    weightKg: 70,
    heightCm: 175,
    age: 25,
    sex: 'MALE' as Sex,
    activityLevel: 'MODERATE' as ActivityLevel,
    goal: 'MAINTAIN' as NutritionGoal,
  };

  readonly chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: 'kcal' },
      },
    },
  };

  readonly chartData = computed<ChartConfiguration<'line'>['data']>(() => {
    const d = this.dashboard();
    if (!d) {
      return { labels: [], datasets: [] };
    }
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
          borderColor: '#15803d',
          backgroundColor: 'rgba(21, 128, 61, 0.14)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
        },
        {
          label: 'Objectif TDEE (kcal)',
          data: d.history.map(() => d.targets.targetCalories),
          borderColor: '#d97706',
          borderDash: [6, 6],
          fill: false,
          pointRadius: 0,
        },
      ],
    };
  });

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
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
      error: () => {
        // Erreur déjà remontée par getDashboard si backend injoignable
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
      },
      error: (err: HttpErrorResponse) => {
        this.savingProfile.set(false);
        this.error.set(formatHttpError(err));
      },
    });
  }

  pct(consumed: number, target: number): number {
    if (target <= 0) return 0;
    return Math.min(100, Math.round((consumed / target) * 100));
  }
}
