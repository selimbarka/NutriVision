import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MealDetail } from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-scanner',
  standalone: true,
  imports: [DecimalPipe, RouterLink, SourceBadgeComponent],
  template: `
    <div class="scanner-grid">
      <section class="card">
        <h2>Scanner une assiette</h2>
        <p class="muted subtitle">
          Importez la photo d'un repas : l'IA identifie le plat, détaille les ingrédients et calcule les calories exactes (Atwater).
        </p>

        <label
          class="dropzone"
          [class.dragging]="isDragging()"
          (dragover)="onDragOver($event)"
          (dragleave)="isDragging.set(false)"
          (drop)="onDrop($event)"
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            [disabled]="loading()"
            (change)="onFileSelected($event)"
          />
          @if (previewUrl(); as url) {
            <img class="preview" [src]="url" [alt]="file()?.name ?? 'Aperçu du repas'" />
          } @else {
            <div class="dropzone-empty">
              <span class="dropzone-icon">📷</span>
              <strong>Cliquez ou déposez une photo de plat</strong>
              <span class="muted">JPEG, PNG, WebP ou GIF · 5 Mo max (redimensionné automatiquement à 1024px)</span>
            </div>
          }
        </label>

        <div class="actions">
          <button
            type="button"
            class="btn btn-primary"
            (click)="analyze()"
            [disabled]="!file() || meal() !== null || loading()"
          >
            {{ loading() ? 'Analyse Vision en cours…' : 'Analyser ce plat' }}
          </button>

          @if (file()) {
            <button type="button" class="btn btn-secondary" (click)="reset()" [disabled]="loading()">
              Nouvelle photo
            </button>
          }
        </div>

        @if (error(); as msg) {
          <p class="alert-error" role="alert">{{ msg }}</p>
        }
      </section>

      @if (meal(); as currentMeal) {
        @if (currentMeal.currentAnalysis; as analysis) {
          <section class="card result-card">
            <div class="result-header">
              <div>
                <div class="title-row">
                  <h2>{{ analysis.dishName }}</h2>
                  <app-source-badge [source]="analysis.source" />
                </div>
                <span class="muted">Version v{{ analysis.version }}</span>
              </div>
              <a class="btn btn-secondary" [routerLink]="['/meals', currentMeal.id]">
                Corriger / Détails →
              </a>
            </div>

            <div class="macros-grid">
              <div class="macro-tile kcal">
                <div class="label">Calories</div>
                <div class="value">{{ analysis.calories | number: '1.0-0' }} kcal</div>
              </div>
              <div class="macro-tile">
                <div class="label">Glucides</div>
                <div class="value">{{ analysis.carbsG | number: '1.0-1' }} g</div>
              </div>
              <div class="macro-tile">
                <div class="label">Lipides</div>
                <div class="value">{{ analysis.fatG | number: '1.0-1' }} g</div>
              </div>
              <div class="macro-tile">
                <div class="label">Protéines</div>
                <div class="value">{{ analysis.proteinG | number: '1.0-1' }} g</div>
              </div>
            </div>

            @if (analysis.healthTip) {
              <div class="tip-box">
                <strong>Conseil santé :</strong> {{ analysis.healthTip }}
              </div>
            }

            @if (analysis.ingredients.length > 0) {
              <h3>Ingrédients estimés</h3>
              <ul class="ingredients-list">
                @for (ing of analysis.ingredients; track ing.name) {
                  <li>
                    <span class="ing-name">{{ ing.name }} <small class="muted">({{ ing.quantityGrams | number: '1.0-0' }} g)</small></span>
                    <span class="ing-meta">
                      <strong>{{ ing.calories | number: '1.0-0' }} kcal</strong> ·
                      G {{ ing.carbsG | number: '1.0-1' }}g · L {{ ing.fatG | number: '1.0-1' }}g · P {{ ing.proteinG | number: '1.0-1' }}g
                    </span>
                  </li>
                }
              </ul>
            }
          </section>
        }
      }
    </div>
  `,
  styles: `
    .scanner-grid {
      display: grid;
      gap: 1.5rem;
    }
    h2 {
      margin: 0;
      font-size: 1.3rem;
    }
    h3 {
      margin: 1.25rem 0 0.6rem;
      font-size: 1rem;
    }
    .subtitle {
      margin: 0.35rem 0 1.2rem;
      font-size: 0.94rem;
    }
    .dropzone {
      display: block;
      border: 2px dashed var(--border);
      border-radius: 12px;
      padding: 1.5rem;
      text-align: center;
      background: var(--surface-subtle);
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;

      input[type='file'] {
        display: none;
      }

      &:hover,
      &.dragging {
        border-color: var(--primary);
        background: #f0fdf4;
      }
    }
    .dropzone-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      padding: 1.5rem 0;
    }
    .dropzone-icon {
      font-size: 2rem;
    }
    .preview {
      max-height: 320px;
      max-width: 100%;
      border-radius: 10px;
      object-fit: cover;
    }
    .actions {
      margin-top: 1.1rem;
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .result-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1rem;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
    }
    .tip-box {
      margin-top: 1rem;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      font-size: 0.93rem;
    }
    .ingredients-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.45rem;

      li {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        flex-wrap: wrap;
        padding: 0.55rem 0.75rem;
        border-radius: 8px;
        background: var(--surface-subtle);
        border: 1px solid var(--border);
        font-size: 0.9rem;
      }
    }
    .ing-meta {
      color: var(--text-muted);
      font-size: 0.85rem;

      strong {
        color: var(--text);
      }
    }
  `,
})
export class ScannerComponent {
  private readonly api = inject(ItadakiApiService);

  readonly file = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly meal = signal<MealDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly isDragging = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revokePreview());
  }

  onFileSelected(event: Event): void {
    const selected = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.selectFile(selected);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const dropped = event.dataTransfer?.files?.[0] ?? null;
    this.selectFile(dropped);
  }

  private selectFile(selected: File | null): void {
    this.revokePreview();
    this.meal.set(null);
    this.error.set(null);

    if (selected && selected.size > MAX_FILE_BYTES) {
      this.file.set(null);
      this.error.set('Image trop volumineuse : 5 Mo maximum.');
      return;
    }

    this.file.set(selected);
    this.previewUrl.set(selected ? URL.createObjectURL(selected) : null);
  }

  analyze(): void {
    const selected = this.file();
    if (!selected || this.loading() || this.meal()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.api.analyzeMeal(selected).subscribe({
      next: (created) => {
        this.meal.set(created);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(formatHttpError(err));
      },
    });
  }

  reset(): void {
    this.revokePreview();
    this.file.set(null);
    this.meal.set(null);
    this.error.set(null);
  }

  private revokePreview(): void {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.previewUrl.set(null);
    }
  }
}
