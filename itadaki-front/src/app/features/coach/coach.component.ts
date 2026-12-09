import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Dashboard, RecipeSuggestion } from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { formatHttpError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-coach',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  template: `
    <div class="coach-stack">
      <section class="card">
        <h2>Coach Cuisine · Suggestion MCP</h2>
        <p class="muted subtitle">
          Le Coach analyse votre budget nutritionnel restant aujourd'hui et propose une recette équilibrée
          en s'appuyant sur <code>CalorieCalculatorTool</code> (Atwater) et Open Food Facts / TheMealDB MCP.
        </p>

        @if (dashboard(); as d) {
          <div class="macros-grid budget-grid">
            <div class="macro-tile kcal">
              <div class="label">Calories restantes</div>
              <div class="value">{{ d.remainingCalories | number: '1.0-0' }} kcal</div>
            </div>
            <div class="macro-tile">
              <div class="label">Glucides restants</div>
              <div class="value">{{ d.remainingCarbsG | number: '1.0-0' }} g</div>
            </div>
            <div class="macro-tile">
              <div class="label">Lipides restants</div>
              <div class="value">{{ d.remainingFatG | number: '1.0-0' }} g</div>
            </div>
            <div class="macro-tile">
              <div class="label">Protéines restantes</div>
              <div class="value">{{ d.remainingProteinG | number: '1.0-0' }} g</div>
            </div>
          </div>
        }

        <div class="chips">
          @for (chip of quickPresets; track chip) {
            <button type="button" class="chip" (click)="applyPreset(chip)" [disabled]="loading()">
              {{ chip }}
            </button>
          }
        </div>

        <form class="coach-form" (ngSubmit)="generate()">
          <input
            type="text"
            name="preferences"
            [(ngModel)]="preferences"
            placeholder="Ex. : Rapide en 15 min, végétarien, sans lactose, envie de chaud…"
            [disabled]="loading()"
          />
          <button type="submit" class="btn btn-primary" [disabled]="loading()">
            {{ loading() ? 'Le Coach prépare une recette…' : 'Suggérer une recette' }}
          </button>
        </form>

        @if (error(); as msg) {
          <p class="alert-error" role="alert">{{ msg }}</p>
        }
      </section>

      @if (recipe(); as r) {
        <section class="card recipe-card">
          <div class="recipe-head">
            <div>
              <h3>{{ r.title }}</h3>
              <p class="muted">{{ r.description }}</p>
            </div>
            <span class="source-pill">{{ r.source }}</span>
          </div>

          <div class="macros-grid">
            <div class="macro-tile kcal">
              <div class="label">Calories</div>
              <div class="value">{{ r.calories | number: '1.0-0' }} kcal</div>
            </div>
            <div class="macro-tile">
              <div class="label">Glucides</div>
              <div class="value">{{ r.carbsG | number: '1.0-1' }} g</div>
            </div>
            <div class="macro-tile">
              <div class="label">Lipides</div>
              <div class="value">{{ r.fatG | number: '1.0-1' }} g</div>
            </div>
            <div class="macro-tile">
              <div class="label">Protéines</div>
              <div class="value">{{ r.proteinG | number: '1.0-1' }} g</div>
            </div>
          </div>

          @if (r.nutritionRationale) {
            <div class="rationale">
              <strong>Pourquoi cette recette :</strong> {{ r.nutritionRationale }}
            </div>
          }

          <div class="recipe-columns">
            <div>
              <h4>Ingrédients</h4>
              <ul>
                @for (ing of r.ingredients; track ing) {
                  <li>{{ ing }}</li>
                }
              </ul>
            </div>
            <div>
              <h4>Préparation</h4>
              <ol>
                @for (step of r.steps; track step) {
                  <li>{{ step }}</li>
                }
              </ol>
            </div>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .coach-stack {
      display: grid;
      gap: 1.5rem;
    }
    h2 {
      margin: 0;
      font-size: 1.35rem;
    }
    .subtitle {
      margin: 0.35rem 0 1.2rem;
      font-size: 0.93rem;
    }
    .budget-grid {
      margin-bottom: 1.2rem;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-bottom: 0.85rem;
    }
    .chip {
      padding: 0.32rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-subtle);
      font-size: 0.82rem;
      cursor: pointer;

      &:hover:not(:disabled) {
        border-color: var(--primary);
        color: var(--primary);
      }
    }
    .coach-form {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;

      input {
        flex: 1 1 280px;
        padding: 0.65rem 0.85rem;
        border: 1px solid var(--border);
        border-radius: 10px;
      }
    }
    .recipe-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1rem;

      h3 {
        margin: 0;
        font-size: 1.3rem;
      }
      p {
        margin: 0.3rem 0 0;
      }
    }
    .source-pill {
      padding: 0.25rem 0.7rem;
      border-radius: 999px;
      background: #e0f2fe;
      color: #0369a1;
      font-size: 0.78rem;
      font-weight: 600;
    }
    .rationale {
      margin-top: 1rem;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      font-size: 0.92rem;
    }
    .recipe-columns {
      margin-top: 1.25rem;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
      gap: 1.5rem;

      @media (max-width: 700px) {
        grid-template-columns: 1fr;
      }

      h4 {
        margin: 0 0 0.6rem;
        font-size: 1rem;
      }
      ul,
      ol {
        margin: 0;
        padding-left: 1.2rem;
        display: grid;
        gap: 0.4rem;
        font-size: 0.93rem;
      }
    }
  `,
})
export class CoachComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);

  readonly dashboard = signal<Dashboard | null>(null);
  readonly recipe = signal<RecipeSuggestion | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  preferences = '';
  readonly quickPresets = [
    'Rapide en 15 min',
    'Riche en protéines',
    'Végétarien',
    'Léger pour le soir',
  ];

  ngOnInit(): void {
    this.api.getDashboard(1).subscribe({
      next: (dash) => this.dashboard.set(dash),
      error: (err: HttpErrorResponse) => this.error.set(formatHttpError(err)),
    });
  }

  applyPreset(preset: string): void {
    this.preferences = preset;
  }

  generate(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);

    this.api.suggestRecipe(this.preferences).subscribe({
      next: (suggestion) => {
        this.recipe.set(suggestion);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(formatHttpError(err));
      },
    });
  }
}
