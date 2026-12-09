import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TuiButton, TuiIcon, TuiInput, TuiSlider } from '@taiga-ui/core';
import { TuiBadge, TuiProgress, TuiSegmented } from '@taiga-ui/kit';
import { TuiCardLarge } from '@taiga-ui/layout';

import {
  ActivityLevel,
  NutritionGoal,
  UpdateProfileRequest,
} from '../../core/models/itadaki.models';

interface ActivityOption {
  id: ActivityLevel;
  label: string;
  factor: string;
  mult: number;
  hint: string;
}

interface GoalOption {
  id: NutritionGoal;
  label: string;
  deltaLabel: string;
  delta: number;
}

const ACTIVITY_OPTIONS: ActivityOption[] = [
  { id: 'SEDENTARY', label: 'Sédentaire', factor: '×1,2', mult: 1.2, hint: 'Bureau' },
  { id: 'LIGHT', label: 'Léger', factor: '×1,375', mult: 1.375, hint: '1–3x / sem' },
  { id: 'MODERATE', label: 'Modéré', factor: '×1,55', mult: 1.55, hint: '3–5x / sem' },
  { id: 'ACTIVE', label: 'Actif', factor: '×1,725', mult: 1.725, hint: '6–7x / sem' },
  { id: 'VERY_ACTIVE', label: 'Très actif', factor: '×1,9', mult: 1.9, hint: 'Athlète' },
];

const GOAL_OPTIONS: GoalOption[] = [
  { id: 'LOSE', label: 'Perte (-400)', deltaLabel: '-400 kcal', delta: -400 },
  { id: 'MAINTAIN', label: 'Maintien (0)', deltaLabel: '0 kcal', delta: 0 },
  { id: 'GAIN', label: 'Masse (+300)', deltaLabel: '+300 kcal', delta: 300 },
];

@Component({
  selector: 'app-profile-tdee-studio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    FormsModule,
    TuiBadge,
    TuiButton,
    TuiCardLarge,
    TuiIcon,
    TuiProgress,
    TuiSegmented,
    TuiSlider,
    TuiInput,
  ],
  template: `
    <div class="studio-grid">
      <!-- Configurateur officiel Taiga UI -->
      <form tuiCardLarge appearance="floating" class="builder-card" (ngSubmit)="save.emit()">
        <header class="builder-head">
          <h2>Profil & Métabolisme</h2>
          <p class="muted">Ajustez vos paramètres : le BMR, le TDEE et vos macros cibles se recalculent en direct.</p>
        </header>

        <div class="identity-row">
          <tui-textfield iconStart="@tui.user">
            <label tuiLabel>Prénom / Nom</label>
            <input
              tuiInput
              id="profile-name"
              type="text"
              name="name"
              [ngModel]="form().name"
              (ngModelChange)="patch({ name: $event })"
              required
              [disabled]="saving()"
            />
          </tui-textfield>

          <div class="field-box">
            <span class="field-label">Sexe biologique</span>
            <tui-segmented
              size="m"
              [activeItemIndex]="form().sex === 'MALE' ? 0 : 1"
              (activeItemIndexChange)="patch({ sex: $event === 0 ? 'MALE' : 'FEMALE' })"
            >
              <button type="button" [disabled]="saving()">Homme</button>
              <button type="button" [disabled]="saving()">Femme</button>
            </tui-segmented>
          </div>
        </div>

        <div class="bio-grid">
          <div class="bio-tile">
            <div class="bio-top">
              <span class="field-label">Poids</span>
              <div class="steppers">
                <button tuiIconButton type="button" appearance="secondary-grayscale" size="xs" iconStart="@tui.minus" (click)="step('weightKg', -0.5, 20, 350)" [disabled]="saving()" aria-label="Diminuer le poids"></button>
                <button tuiIconButton type="button" appearance="secondary-grayscale" size="xs" iconStart="@tui.plus" (click)="step('weightKg', 0.5, 20, 350)" [disabled]="saving()" aria-label="Augmenter le poids"></button>
              </div>
            </div>
            <div class="bio-val tabular-nums">
              <strong>{{ form().weightKg | number: '1.0-1' }}</strong>
              <span>kg</span>
            </div>
            <input
              tuiSlider
              type="range"
              size="s"
              [min]="35"
              [max]="160"
              [step]="0.5"
              [ngModel]="form().weightKg"
              name="weightSlider"
              (ngModelChange)="patch({ weightKg: +$event })"
              [disabled]="saving()"
            />
          </div>

          <div class="bio-tile">
            <div class="bio-top">
              <span class="field-label">Taille</span>
              <div class="steppers">
                <button tuiIconButton type="button" appearance="secondary-grayscale" size="xs" iconStart="@tui.minus" (click)="step('heightCm', -1, 80, 250)" [disabled]="saving()" aria-label="Diminuer la taille"></button>
                <button tuiIconButton type="button" appearance="secondary-grayscale" size="xs" iconStart="@tui.plus" (click)="step('heightCm', 1, 80, 250)" [disabled]="saving()" aria-label="Augmenter la taille"></button>
              </div>
            </div>
            <div class="bio-val tabular-nums">
              <strong>{{ form().heightCm | number: '1.0-0' }}</strong>
              <span>cm</span>
            </div>
            <input
              tuiSlider
              type="range"
              size="s"
              [min]="130"
              [max]="220"
              [step]="1"
              [ngModel]="form().heightCm"
              name="heightSlider"
              (ngModelChange)="patch({ heightCm: +$event })"
              [disabled]="saving()"
            />
          </div>

          <div class="bio-tile">
            <div class="bio-top">
              <span class="field-label">Âge</span>
              <div class="steppers">
                <button tuiIconButton type="button" appearance="secondary-grayscale" size="xs" iconStart="@tui.minus" (click)="step('age', -1, 10, 120)" [disabled]="saving()" aria-label="Diminuer l'âge"></button>
                <button tuiIconButton type="button" appearance="secondary-grayscale" size="xs" iconStart="@tui.plus" (click)="step('age', 1, 10, 120)" [disabled]="saving()" aria-label="Augmenter l'âge"></button>
              </div>
            </div>
            <div class="bio-val tabular-nums">
              <strong>{{ form().age | number: '1.0-0' }}</strong>
              <span>ans</span>
            </div>
            <input
              tuiSlider
              type="range"
              size="s"
              [min]="14"
              [max]="90"
              [step]="1"
              [ngModel]="form().age"
              name="ageSlider"
              (ngModelChange)="patch({ age: +$event })"
              [disabled]="saving()"
            />
          </div>
        </div>

        <div class="section-block">
          <span class="field-label">Niveau d'activité physique</span>
          <tui-segmented
            size="m"
            [activeItemIndex]="activityIndex()"
            (activeItemIndexChange)="setActivityByIndex($event)"
            class="full-seg"
          >
            @for (act of activities; track act.id) {
              <button type="button" [disabled]="saving()">
                {{ act.label }}
              </button>
            }
          </tui-segmented>
          <span class="muted tiny">
            Sélectionné : <strong>{{ activeActivity().label }}</strong> ({{ activeActivity().hint }} · {{ activeActivity().factor }})
          </span>
        </div>

        <div class="section-block">
          <span class="field-label">Objectif nutritionnel</span>
          <tui-segmented
            size="m"
            [activeItemIndex]="goalIndex()"
            (activeItemIndexChange)="setGoalByIndex($event)"
            class="full-seg"
          >
            @for (g of goals; track g.id) {
              <button type="button" [disabled]="saving()">
                {{ g.label }}
              </button>
            }
          </tui-segmented>
        </div>

        <div class="builder-footer">
          <button
            tuiButton
            type="submit"
            appearance="primary"
            size="m"
            iconStart="@tui.sparkles"
            [disabled]="saving()"
          >
            {{ saving() ? 'Enregistrement…' : 'Enregistrer et appliquer' }}
          </button>

          @if (savedMessage(); as ok) {
            <span tuiBadge size="m" appearance="positive">{{ ok }}</span>
          }
        </div>
      </form>

      <!-- Projection en temps réel (Taiga UI Card + Progress Circles) -->
      <aside tuiCardLarge appearance="floating" class="preview-card">
        <span tuiBadge size="s" appearance="positive">PROJECTION EN TEMPS RÉEL</span>

        <div class="preview-kcal tabular-nums">
          <strong>{{ liveTargets().targetCalories | number: '1.0-0' }}</strong>
          <span>kcal / jour</span>
        </div>

        <div class="preview-chips tabular-nums">
          <span tuiBadge size="m" appearance="neutral">BMR {{ liveTargets().bmr | number: '1.0-0' }}</span>
          <span tuiBadge size="m" appearance="neutral">TDEE {{ liveTargets().tdee | number: '1.0-0' }}</span>
          <span tuiBadge size="m" appearance="info">IMC {{ bmi().value | number: '1.1-1' }} · {{ bmi().label }}</span>
        </div>

        <div class="preview-rings">
          <div class="tui-ring-item">
            <label tuiProgressLabel>
              <strong class="tabular-nums">{{ liveTargets().proteinG | number: '1.0-0' }}g</strong>
              <tui-progress-circle size="xl" [max]="100" [value]="25" color="var(--protein)" />
            </label>
            <span class="ring-caption">Protéines (25%)</span>
          </div>
          <div class="tui-ring-item">
            <label tuiProgressLabel>
              <strong class="tabular-nums">{{ liveTargets().carbsG | number: '1.0-0' }}g</strong>
              <tui-progress-circle size="xl" [max]="100" [value]="45" color="var(--carbs)" />
            </label>
            <span class="ring-caption">Glucides (45%)</span>
          </div>
          <div class="tui-ring-item">
            <label tuiProgressLabel>
              <strong class="tabular-nums">{{ liveTargets().fatG | number: '1.0-0' }}g</strong>
              <tui-progress-circle size="xl" [max]="100" [value]="30" color="var(--fat)" />
            </label>
            <span class="ring-caption">Lipides (30%)</span>
          </div>
        </div>

        <p class="preview-note">
          <tui-icon icon="@tui.activity" [style.font-size.rem]="0.9" />
          <span>
            Équation de <strong>Mifflin-St Jeor</strong> (identique au backend). Cliquez sur
            <em>Enregistrer et appliquer</em> pour mettre à jour le Dashboard.
          </span>
        </p>
      </aside>
    </div>
  `,
  styles: `
    .studio-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.92fr);
      gap: 1.2rem;
      align-items: start;
      animation: fadeSlideUp 0.35s ease both;

      > * {
        min-width: 0;
      }

      @media (max-width: 920px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .builder-card {
      display: flex;
      flex-direction: column;
      gap: 1.2rem;
    }

    .builder-head {
      h2 {
        margin: 0;
        font-size: 1.15rem;
        font-weight: 700;
      }
      p {
        margin: 0.2rem 0 0;
        font-size: 0.85rem;
      }
    }

    .field-label {
      display: block;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }

    .identity-row {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
      gap: 0.9rem;
      align-items: end;

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }

    .field-box {
      display: flex;
      flex-direction: column;
      gap: 0.42rem;
    }

    .bio-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .bio-tile {
      padding: 0.85rem 0.95rem 0.9rem;
      border-radius: 0.85rem;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .bio-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .steppers {
      display: inline-flex;
      gap: 4px;
    }

    .bio-val {
      display: flex;
      align-items: baseline;
      gap: 0.28rem;

      strong {
        font-size: 1.5rem;
        font-weight: 800;
        line-height: 1.1;
      }
      span {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-muted);
      }
    }

    .section-block {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .full-seg {
      width: 100%;
      max-width: 100%;
      overflow-x: auto;
    }

    .tiny {
      font-size: 0.78rem;
    }

    .builder-footer {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      flex-wrap: wrap;
      padding-top: 0.25rem;
    }

    .preview-card {
      position: sticky;
      top: 1.25rem;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 1.05rem;
    }

    .preview-kcal {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;

      strong {
        font-size: 2.5rem;
        font-weight: 800;
        line-height: 1;
        color: var(--primary);
      }

      span {
        font-size: 0.92rem;
        font-weight: 600;
        color: var(--text-muted);
      }
    }

    .preview-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .preview-rings {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.5rem;
      justify-items: center;
      padding: 0.9rem 0.5rem;
      border-radius: 0.85rem;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
    }

    .tui-ring-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
    }

    .ring-caption {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--text-muted);
      text-align: center;
    }

    .preview-note {
      margin: 0;
      font-size: 0.78rem;
      line-height: 1.45;
      color: var(--text-muted);
      display: flex;
      align-items: flex-start;
      gap: 0.4rem;
    }
  `,
})
export class ProfileTdeeStudioComponent {
  readonly form = input.required<UpdateProfileRequest>();
  readonly saving = input<boolean>(false);
  readonly savedMessage = input<string | null>(null);

  readonly formChange = output<UpdateProfileRequest>();
  readonly save = output<void>();

  readonly activities = ACTIVITY_OPTIONS;
  readonly goals = GOAL_OPTIONS;

  private readonly revision = signal(0);

  readonly activityIndex = computed(() => {
    this.revision();
    const idx = ACTIVITY_OPTIONS.findIndex((o) => o.id === this.form().activityLevel);
    return idx >= 0 ? idx : 2;
  });

  readonly activeActivity = computed(() => ACTIVITY_OPTIONS[this.activityIndex()]);

  readonly goalIndex = computed(() => {
    this.revision();
    const idx = GOAL_OPTIONS.findIndex((o) => o.id === this.form().goal);
    return idx >= 0 ? idx : 1;
  });

  readonly liveTargets = computed(() => {
    this.revision();
    const f = this.form();
    const w = Math.max(20, Number(f.weightKg) || 70);
    const h = Math.max(80, Number(f.heightCm) || 175);
    const a = Math.max(10, Number(f.age) || 25);
    const sexOffset = f.sex === 'MALE' ? 5 : -161;
    const rawBmr = 10 * w + 6.25 * h - 5 * a + sexOffset;
    const bmr = Math.round(rawBmr);
    const mult = ACTIVITY_OPTIONS.find((o) => o.id === f.activityLevel)?.mult ?? 1.55;
    const tdee = Math.round(rawBmr * mult);
    const delta = GOAL_OPTIONS.find((o) => o.id === f.goal)?.delta ?? 0;
    const targetCalories = Math.max(1200, Math.round(tdee + delta));
    return {
      bmr,
      tdee,
      targetCalories,
      carbsG: Math.round(((targetCalories * 0.45) / 4) * 10) / 10,
      fatG: Math.round(((targetCalories * 0.3) / 9) * 10) / 10,
      proteinG: Math.round(((targetCalories * 0.25) / 4) * 10) / 10,
    };
  });

  readonly bmi = computed(() => {
    this.revision();
    const f = this.form();
    const hM = Math.max(0.8, (Number(f.heightCm) || 175) / 100);
    const value = (Number(f.weightKg) || 70) / (hM * hM);
    const label =
      value < 18.5 ? 'Insuffisant' : value < 25 ? 'Normal' : value < 30 ? 'Surpoids' : 'Élevé';
    return { value, label };
  });

  setActivityByIndex(idx: number): void {
    const opt = ACTIVITY_OPTIONS[idx];
    if (opt) this.patch({ activityLevel: opt.id });
  }

  setGoalByIndex(idx: number): void {
    const opt = GOAL_OPTIONS[idx];
    if (opt) this.patch({ goal: opt.id });
  }

  patch(partial: Partial<UpdateProfileRequest>): void {
    const next: UpdateProfileRequest = { ...this.form(), ...partial };
    this.revision.update((n) => n + 1);
    this.formChange.emit(next);
  }

  step(field: 'weightKg' | 'heightCm' | 'age', delta: number, min: number, max: number): void {
    const current = Number(this.form()[field]) || min;
    const next = Math.min(max, Math.max(min, Math.round((current + delta) * 10) / 10));
    this.patch({ [field]: next });
  }
}
