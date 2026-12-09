import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { MealDetail } from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';

@Component({
  selector: 'app-meal-detail',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, SourceBadgeComponent],
  template: `
    <div class="back-row">
      <a class="muted back-link" routerLink="/history">← Retour à l'historique</a>
      @if (meal(); as m) {
        <button type="button" class="btn btn-danger btn-sm" (click)="deleteMeal(m.id)">
          Supprimer ce repas
        </button>
      }
    </div>

    @if (loading()) {
      <div class="card muted">Chargement du repas…</div>
    } @else if (error()) {
      <div class="alert-error" role="alert">{{ error() }}</div>
    } @else {
      @if (meal(); as m) {
      @if (m.currentAnalysis; as current) {
        <div class="detail-layout">
          <section class="card hero-card">
            <img class="hero-img" [src]="m.imageUrl" [alt]="current.dishName" />
            <div class="hero-info">
              <div class="title-row">
                <h1>{{ current.dishName }}</h1>
                <app-source-badge [source]="current.source" />
              </div>
              <p class="muted">
                Consommé le {{ m.eatenAt | date: 'dd/MM/yyyy à HH:mm' }} · Version en vigueur : v{{ current.version }}
              </p>

              <div class="macros-grid">
                <div class="macro-tile kcal">
                  <div class="label">Calories</div>
                  <div class="value">{{ current.calories | number: '1.0-0' }} kcal</div>
                </div>
                <div class="macro-tile">
                  <div class="label">Glucides</div>
                  <div class="value">{{ current.carbsG | number: '1.0-1' }} g</div>
                </div>
                <div class="macro-tile">
                  <div class="label">Lipides</div>
                  <div class="value">{{ current.fatG | number: '1.0-1' }} g</div>
                </div>
                <div class="macro-tile">
                  <div class="label">Protéines</div>
                  <div class="value">{{ current.proteinG | number: '1.0-1' }} g</div>
                </div>
              </div>

              @if (current.healthTip) {
                <div class="tip-box">
                  <strong>Conseil santé :</strong> {{ current.healthTip }}
                </div>
              }

              @if (current.ingredients.length > 0) {
                <h3>Ingrédients</h3>
                <ul class="ingredients-list">
                  @for (ing of current.ingredients; track ing.name) {
                    <li>
                      <span>{{ ing.name }} <small class="muted">({{ ing.quantityGrams | number: '1.0-0' }} g)</small></span>
                      <span class="muted">
                        <strong>{{ ing.calories | number: '1.0-0' }} kcal</strong> ·
                        G {{ ing.carbsG | number: '1.0-1' }}g · L {{ ing.fatG | number: '1.0-1' }}g · P {{ ing.proteinG | number: '1.0-1' }}g
                      </span>
                    </li>
                  }
                </ul>
              }
            </div>
          </section>

          <section class="card">
            <h2>Corriger cette analyse</h2>
            <div class="tabs">
              <button
                type="button"
                class="tab"
                [class.active]="mode() === 'ai'"
                (click)="mode.set('ai')"
              >
                Mode 1 · Ré-analyse IA (v{{ current.version + 1 }})
              </button>
              <button
                type="button"
                class="tab"
                [class.active]="mode() === 'manual'"
                (click)="mode.set('manual')"
              >
                Mode 2 · Correction manuelle
              </button>
            </div>

            @if (mode() === 'ai') {
              <form class="form" (ngSubmit)="submitAiRefine(m.id)">
                <label>
                  <span>Indiquez ce qui est erroné (plat, ingrédients, portion…)</span>
                  <textarea
                    rows="3"
                    name="feedback"
                    [(ngModel)]="feedback"
                    placeholder="Ex. : Ce ne sont pas des pâtes mais un risotto aux champignons, environ 280 g sans crème."
                    [disabled]="saving()"
                  ></textarea>
                </label>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="!feedback.trim() || saving()"
                >
                  {{ saving() ? 'Ré-analyse IA en cours…' : 'Relancer l’analyse IA' }}
                </button>
              </form>
            } @else {
              <form class="form" (ngSubmit)="submitManual(m.id)">
                <label>
                  <span>Nom du plat</span>
                  <input type="text" name="dishName" [(ngModel)]="manualDishName" required [disabled]="saving()" />
                </label>

                <div class="manual-macros">
                  <label>
                    <span>Glucides (g)</span>
                    <input type="number" min="0" step="0.5" name="carbs" [(ngModel)]="manualCarbs" [disabled]="saving()" />
                  </label>
                  <label>
                    <span>Lipides (g)</span>
                    <input type="number" min="0" step="0.5" name="fat" [(ngModel)]="manualFat" [disabled]="saving()" />
                  </label>
                  <label>
                    <span>Protéines (g)</span>
                    <input type="number" min="0" step="0.5" name="protein" [(ngModel)]="manualProtein" [disabled]="saving()" />
                  </label>
                </div>

                <p class="atwater-preview">
                  Calories Atwater calculées automatiquement (4G + 4P + 9L) :
                  <strong>{{ previewAtwater | number: '1.0-0' }} kcal</strong>
                </p>

                <label>
                  <span>Note (optionnelle)</span>
                  <input type="text" name="note" [(ngModel)]="manualNote" placeholder="Ex. : Pesé sur balance de cuisine" [disabled]="saving()" />
                </label>

                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="!manualDishName.trim() || saving()"
                >
                  {{ saving() ? 'Enregistrement…' : 'Enregistrer cette version manuelle' }}
                </button>
              </form>
            }

            @if (actionError(); as errMsg) {
              <p class="alert-error" role="alert">{{ errMsg }}</p>
            }
            @if (actionSuccess(); as okMsg) {
              <p class="alert-success">{{ okMsg }}</p>
            }
          </section>

          <section class="card">
            <h2>Historique des versions ({{ m.analyses.length }})</h2>
            <ol class="timeline">
              @for (v of m.analyses; track v.id) {
                <li [class.current]="v.version === current.version">
                  <div class="timeline-head">
                    <div class="timeline-title">
                      <strong>v{{ v.version }} · {{ v.dishName }}</strong>
                      <app-source-badge [source]="v.source" />
                      @if (v.version === current.version) {
                        <span class="active-tag">En vigueur</span>
                      }
                    </div>
                    <time class="muted">{{ v.analyzedAt | date: 'dd/MM/yyyy HH:mm' }}</time>
                  </div>
                  <div class="timeline-macros">
                    <strong>{{ v.calories | number: '1.0-0' }} kcal</strong> ·
                    G {{ v.carbsG | number: '1.0-1' }} g ·
                    L {{ v.fatG | number: '1.0-1' }} g ·
                    P {{ v.proteinG | number: '1.0-1' }} g
                  </div>
                  @if (v.userFeedback) {
                    <p class="feedback-quote">« {{ v.userFeedback }} »</p>
                  }
                </li>
              }
            </ol>
          </section>
        </div>
      }
      }
    }
  `,
  styles: `
    .back-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .back-link {
      font-weight: 600;
      font-size: 0.9rem;

      &:hover {
        color: var(--primary);
      }
    }
    .btn-sm {
      padding: 0.42rem 0.8rem;
      font-size: 0.82rem;
    }
    .detail-layout {
      display: grid;
      gap: 1.5rem;
    }
    .hero-card {
      display: grid;
      grid-template-columns: 320px minmax(0, 1fr);
      gap: 1.5rem;

      @media (max-width: 780px) {
        grid-template-columns: 1fr;
      }
    }
    .hero-img {
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      border-radius: 10px;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      flex-wrap: wrap;

      h1 {
        margin: 0;
        font-size: 1.45rem;
      }
    }
    h2 {
      margin: 0 0 1rem;
      font-size: 1.2rem;
    }
    h3 {
      margin: 1.1rem 0 0.5rem;
      font-size: 0.96rem;
    }
    .tip-box {
      margin-top: 1rem;
      padding: 0.8rem 1rem;
      border-radius: 10px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      font-size: 0.92rem;
    }
    .ingredients-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.4rem;

      li {
        display: flex;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0.5rem 0.75rem;
        border-radius: 8px;
        background: var(--surface-subtle);
        border: 1px solid var(--border);
        font-size: 0.88rem;
      }
    }
    .tabs {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1rem;
      flex-wrap: wrap;
    }
    .tab {
      padding: 0.55rem 1rem;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface-subtle);
      font-weight: 600;
      font-size: 0.88rem;
      cursor: pointer;

      &.active {
        background: var(--primary-soft);
        color: var(--primary);
        border-color: #86efac;
      }
    }
    .form {
      display: grid;
      gap: 0.9rem;

      label {
        display: grid;
        gap: 0.35rem;
        font-size: 0.88rem;
        font-weight: 600;
      }

      input,
      textarea {
        padding: 0.6rem 0.8rem;
        border: 1px solid var(--border);
        border-radius: 9px;
        background: #fff;
        font-weight: 400;
      }
    }
    .manual-macros {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }
    .atwater-preview {
      margin: 0;
      font-size: 0.9rem;
      color: var(--text-muted);

      strong {
        color: var(--primary);
      }
    }
    .timeline {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.75rem;

      li {
        padding: 0.85rem 1rem;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: var(--surface-subtle);

        &.current {
          border-color: #86efac;
          background: #f0fdf4;
        }
      }
    }
    .timeline-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
      font-size: 0.9rem;
    }
    .timeline-title {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .active-tag {
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--primary);
      text-transform: uppercase;
    }
    .timeline-macros {
      margin-top: 0.35rem;
      font-size: 0.88rem;
      color: var(--text-muted);

      strong {
        color: var(--text);
      }
    }
    .feedback-quote {
      margin: 0.45rem 0 0;
      font-style: italic;
      font-size: 0.88rem;
      color: var(--text-muted);
    }
  `,
})
export class MealDetailComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly meal = signal<MealDetail | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly mode = signal<'ai' | 'manual'>('ai');
  readonly saving = signal(false);
  readonly actionError = signal<string | null>(null);
  readonly actionSuccess = signal<string | null>(null);

  feedback = '';
  manualDishName = '';
  manualCarbs = 0;
  manualFat = 0;
  manualProtein = 0;
  manualNote = '';

  get previewAtwater(): number {
    const c = Math.max(0, Number(this.manualCarbs) || 0);
    const f = Math.max(0, Number(this.manualFat) || 0);
    const p = Math.max(0, Number(this.manualProtein) || 0);
    return Math.round(c * 4 + p * 4 + f * 9);
  }

  ngOnInit(): void {
    this.loadMeal(Number(this.id()));
  }

  private loadMeal(mealId: number): void {
    this.loading.set(true);
    this.api.getMeal(mealId).subscribe({
      next: (data) => {
        this.meal.set(data);
        this.syncManualDefaults(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(formatHttpError(err));
      },
    });
  }

  private syncManualDefaults(data: MealDetail): void {
    const cur = data.currentAnalysis;
    if (!cur) return;
    this.manualDishName = cur.dishName;
    this.manualCarbs = cur.carbsG;
    this.manualFat = cur.fatG;
    this.manualProtein = cur.proteinG;
  }

  submitAiRefine(mealId: number): void {
    if (!this.feedback.trim() || this.saving()) return;
    this.saving.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);

    this.api.reanalyzeMeal(mealId, this.feedback.trim()).subscribe({
      next: () => {
        this.feedback = '';
        this.saving.set(false);
        this.actionSuccess.set('Nouvelle analyse IA enregistrée.');
        this.loadMeal(mealId);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.actionError.set(formatHttpError(err));
      },
    });
  }

  submitManual(mealId: number): void {
    if (!this.manualDishName.trim() || this.saving()) return;
    this.saving.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);

    this.api
      .correctManually(mealId, {
        dishName: this.manualDishName.trim(),
        carbsG: Math.max(0, Number(this.manualCarbs) || 0),
        fatG: Math.max(0, Number(this.manualFat) || 0),
        proteinG: Math.max(0, Number(this.manualProtein) || 0),
        note: this.manualNote.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.manualNote = '';
          this.saving.set(false);
          this.actionSuccess.set('Correction manuelle enregistrée avec recalcul Atwater.');
          this.loadMeal(mealId);
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.actionError.set(formatHttpError(err));
        },
      });
  }

  deleteMeal(mealId: number): void {
    if (!confirm('Supprimer définitivement ce repas ?')) return;
    this.api.deleteMeal(mealId).subscribe({
      next: () => void this.router.navigateByUrl('/history'),
      error: (err: HttpErrorResponse) => this.actionError.set(formatHttpError(err)),
    });
  }
}
