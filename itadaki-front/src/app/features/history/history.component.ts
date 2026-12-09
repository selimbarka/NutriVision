import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MealSummary } from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, SourceBadgeComponent],
  template: `
    <section class="header-row">
      <div>
        <h2>Historique des repas</h2>
        <p class="muted">Cliquez sur un plat pour voir ses ingrédients, son historique de versions ou le corriger.</p>
      </div>
      <a class="btn btn-primary" routerLink="/scanner">+ Scanner un plat</a>
    </section>

    @if (loading()) {
      <div class="card muted">Chargement de l'historique…</div>
    } @else if (error()) {
      <div class="alert-error" role="alert">{{ error() }}</div>
    } @else if (meals().length === 0) {
      <div class="card empty">
        <p>Aucun repas enregistré pour l'instant.</p>
        <a class="btn btn-primary" routerLink="/scanner">Scanner un premier plat</a>
      </div>
    } @else {
      <div class="gallery">
        @for (meal of meals(); track meal.id) {
          @let analysis = meal.currentAnalysis;
          <article class="card meal-card">
            <a class="thumb-link" [routerLink]="['/meals', meal.id]">
              <img [src]="meal.imageUrl" [alt]="analysis?.dishName ?? 'Repas ' + meal.id" loading="lazy" />
              @if (meal.versionsCount > 1) {
                <span class="version-pill">{{ meal.versionsCount }} versions</span>
              }
            </a>

            <div class="card-body">
              <div class="meta-top">
                <time class="muted" [attr.datetime]="meal.eatenAt">
                  {{ meal.eatenAt | date: 'dd/MM/yyyy · HH:mm' }}
                </time>
                @if (analysis) {
                  <app-source-badge [source]="analysis.source" />
                }
              </div>

              <a class="dish-title" [routerLink]="['/meals', meal.id]">
                {{ analysis?.dishName ?? 'Analyse indisponible' }}
              </a>

              @if (analysis) {
                <div class="macros-inline">
                  <strong class="kcal">{{ analysis.calories | number: '1.0-0' }} kcal</strong>
                  <span>G {{ analysis.carbsG | number: '1.0-0' }}g</span>
                  <span>L {{ analysis.fatG | number: '1.0-0' }}g</span>
                  <span>P {{ analysis.proteinG | number: '1.0-0' }}g</span>
                </div>
              }

              <div class="card-actions">
                <a class="btn btn-secondary btn-sm" [routerLink]="['/meals', meal.id]">Détail & Corriger</a>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  (click)="deleteMeal(meal.id)"
                  [disabled]="deletingId() === meal.id"
                >
                  {{ deletingId() === meal.id ? '…' : 'Supprimer' }}
                </button>
              </div>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: `
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1.25rem;

      h2 {
        margin: 0;
        font-size: 1.4rem;
      }
      p {
        margin: 0.25rem 0 0;
        font-size: 0.92rem;
      }
    }
    .empty {
      text-align: center;
      padding: 2.5rem 1.5rem;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 1.25rem;
    }
    .meal-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .thumb-link {
      position: relative;
      display: block;
      aspect-ratio: 16 / 10;
      background: #e5ece7;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.2s ease;
      }

      &:hover img {
        transform: scale(1.03);
      }
    }
    .version-pill {
      position: absolute;
      top: 0.65rem;
      right: 0.65rem;
      background: rgba(22, 34, 25, 0.78);
      color: #fff;
      font-size: 0.74rem;
      font-weight: 600;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
    }
    .card-body {
      padding: 1rem 1.15rem 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      flex: 1;
    }
    .meta-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.8rem;
    }
    .dish-title {
      font-weight: 700;
      font-size: 1.05rem;
      line-height: 1.3;

      &:hover {
        color: var(--primary);
      }
    }
    .macros-inline {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      font-size: 0.86rem;
      color: var(--text-muted);

      .kcal {
        color: var(--primary);
      }
    }
    .card-actions {
      margin-top: auto;
      padding-top: 0.5rem;
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .btn-sm {
      padding: 0.42rem 0.8rem;
      font-size: 0.82rem;
    }
  `,
})
export class HistoryComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);

  readonly meals = signal<MealSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly deletingId = signal<number | null>(null);

  ngOnInit(): void {
    this.api.listMeals().subscribe({
      next: (data) => {
        this.meals.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(formatHttpError(err));
      },
    });
  }

  deleteMeal(id: number): void {
    if (!confirm('Supprimer définitivement ce repas et son image ?')) {
      return;
    }
    this.deletingId.set(id);
    this.api.deleteMeal(id).subscribe({
      next: () => {
        this.meals.update((list) => list.filter((m) => m.id !== id));
        this.deletingId.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.deletingId.set(null);
        this.error.set(formatHttpError(err));
      },
    });
  }
}
