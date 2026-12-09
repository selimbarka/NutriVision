import { DecimalPipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';

import {
  ActivityLevel,
  NutritionGoal,
  UpdateProfileRequest,
} from '../../core/models/itadaki.models';
import { MacroRingComponent } from '../../shared/components/macro-ring.component';
import { ITADAKI_ICONS } from '../../shared/ui/icons';
import { UiAnimatedNumberComponent } from '../../shared/ui/ui-animated-number.component';
import { UiButtonComponent } from '../../shared/ui/ui-button.component';
import { UiSpotlightCardComponent } from '../../shared/ui/ui-spotlight-card.component';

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
  tone: 'coral' | 'sage' | 'sky';
}

const ACTIVITY_OPTIONS: ActivityOption[] = [
  { id: 'SEDENTARY', label: 'Sédentaire', factor: '×1,2', mult: 1.2, hint: 'Bureau' },
  { id: 'LIGHT', label: 'Léger', factor: '×1,375', mult: 1.375, hint: '1–3x / sem' },
  { id: 'MODERATE', label: 'Modéré', factor: '×1,55', mult: 1.55, hint: '3–5x / sem' },
  { id: 'ACTIVE', label: 'Actif', factor: '×1,725', mult: 1.725, hint: '6–7x / sem' },
  { id: 'VERY_ACTIVE', label: 'Très actif', factor: '×1,9', mult: 1.9, hint: 'Athlète' },
];

const GOAL_OPTIONS: GoalOption[] = [
  { id: 'LOSE', label: 'Perte de poids', deltaLabel: '-400 kcal', delta: -400, tone: 'coral' },
  { id: 'MAINTAIN', label: 'Maintien', deltaLabel: '0 kcal', delta: 0, tone: 'sage' },
  { id: 'GAIN', label: 'Prise de masse', deltaLabel: '+300 kcal', delta: 300, tone: 'sky' },
];

@Component({
  selector: 'app-profile-tdee-studio',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    LucideAngularModule,
    MacroRingComponent,
    UiAnimatedNumberComponent,
    UiButtonComponent,
    UiSpotlightCardComponent,
  ],
  template: `
    <div class="studio-grid">
      <!-- Colonne gauche : configurateur tactile sans select natif -->
      <app-ui-spotlight-card>
        <form class="builder-card" (ngSubmit)="save.emit()">
          <header class="builder-head">
            <h2>Profil & Métabolisme</h2>
            <p class="muted">Ajustez vos paramètres : le BMR, le TDEE et vos macros cibles se recalculent en direct.</p>
          </header>

          <!-- Identité + Sexe -->
          <div class="identity-row">
            <label class="field-box">
              <span class="field-label">Prénom / Nom</span>
              <div class="input-wrap">
                <lucide-angular class="in-ico" [img]="icons.User" [size]="15" [strokeWidth]="1.9" />
                <input
                  type="text"
                  name="name"
                  [ngModel]="form().name"
                  (ngModelChange)="patch({ name: $event })"
                  required
                  [disabled]="saving()"
                  placeholder="Votre prénom"
                />
              </div>
            </label>

            <div class="field-box">
              <span class="field-label">Sexe biologique</span>
              <div class="sex-toggle" role="group" aria-label="Sexe biologique">
                <button
                  type="button"
                  class="sex-pill"
                  [class.active]="form().sex === 'MALE'"
                  [disabled]="saving()"
                  (click)="patch({ sex: 'MALE' })"
                >
                  Homme
                </button>
                <button
                  type="button"
                  class="sex-pill"
                  [class.active]="form().sex === 'FEMALE'"
                  [disabled]="saving()"
                  (click)="patch({ sex: 'FEMALE' })"
                >
                  Femme
                </button>
              </div>
            </div>
          </div>

          <!-- 3 Cartes biométriques avec sliders & steppers -->
          <div class="bio-grid">
            <div class="bio-tile">
              <div class="bio-top">
                <span class="field-label">Poids</span>
                <div class="steppers">
                  <button type="button" class="step-btn" [disabled]="saving()" (click)="step('weightKg', -0.5, 20, 350)" aria-label="Diminuer le poids">−</button>
                  <button type="button" class="step-btn" [disabled]="saving()" (click)="step('weightKg', 0.5, 20, 350)" aria-label="Augmenter le poids">+</button>
                </div>
              </div>
              <div class="bio-val tabular-nums">
                <strong>{{ form().weightKg | number: '1.0-1' }}</strong>
                <span>kg</span>
              </div>
              <input
                type="range"
                class="bio-slider"
                min="35"
                max="160"
                step="0.5"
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
                  <button type="button" class="step-btn" [disabled]="saving()" (click)="step('heightCm', -1, 80, 250)" aria-label="Diminuer la taille">−</button>
                  <button type="button" class="step-btn" [disabled]="saving()" (click)="step('heightCm', 1, 80, 250)" aria-label="Augmenter la taille">+</button>
                </div>
              </div>
              <div class="bio-val tabular-nums">
                <strong>{{ form().heightCm | number: '1.0-0' }}</strong>
                <span>cm</span>
              </div>
              <input
                type="range"
                class="bio-slider"
                min="130"
                max="220"
                step="1"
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
                  <button type="button" class="step-btn" [disabled]="saving()" (click)="step('age', -1, 10, 120)" aria-label="Diminuer l'âge">−</button>
                  <button type="button" class="step-btn" [disabled]="saving()" (click)="step('age', 1, 10, 120)" aria-label="Augmenter l'âge">+</button>
                </div>
              </div>
              <div class="bio-val tabular-nums">
                <strong>{{ form().age | number: '1.0-0' }}</strong>
                <span>ans</span>
              </div>
              <input
                type="range"
                class="bio-slider"
                min="14"
                max="90"
                step="1"
                [ngModel]="form().age"
                name="ageSlider"
                (ngModelChange)="patch({ age: +$event })"
                [disabled]="saving()"
              />
            </div>
          </div>

          <!-- Niveau d'activité en cartes cliquables -->
          <div class="section-block">
            <span class="field-label">Niveau d'activité physique</span>
            <div class="activity-grid">
              @for (act of activities; track act.id) {
                <button
                  type="button"
                  class="choice-tile"
                  [class.active]="form().activityLevel === act.id"
                  [disabled]="saving()"
                  (click)="patch({ activityLevel: act.id })"
                >
                  <strong>{{ act.label }}</strong>
                  <span class="choice-sub">{{ act.hint }}</span>
                  <span class="choice-factor tabular-nums">{{ act.factor }}</span>
                </button>
              }
            </div>
          </div>

          <!-- Objectif en 3 cartes tactiles -->
          <div class="section-block">
            <span class="field-label">Objectif nutritionnel</span>
            <div class="goal-grid">
              @for (g of goals; track g.id) {
                <button
                  type="button"
                  class="goal-tile"
                  [class]="'goal-tile tone-' + g.tone + (form().goal === g.id ? ' active' : '')"
                  [disabled]="saving()"
                  (click)="patch({ goal: g.id })"
                >
                  <strong>{{ g.label }}</strong>
                  <span class="goal-delta tabular-nums">{{ g.deltaLabel }}</span>
                </button>
              }
            </div>
          </div>

          <div class="builder-footer">
            <app-ui-button
              type="submit"
              variant="primary"
              size="md"
              [icon]="icons.Sparkles"
              [disabled]="saving()"
            >
              {{ saving() ? 'Enregistrement…' : 'Enregistrer et appliquer' }}
            </app-ui-button>

            @if (savedMessage(); as ok) {
              <span class="saved-inline">{{ ok }}</span>
            }
          </div>
        </form>
      </app-ui-spotlight-card>

      <!-- Colonne droite : Aperçu Live TDEE & Macros -->
      <div class="preview-sticky">
        <app-ui-spotlight-card tone="hero">
          <aside class="preview-card">
            <span class="preview-kicker">
              <lucide-angular [img]="icons.Activity" [size]="14" [strokeWidth]="2" />
              PROJECTION EN TEMPS RÉEL
            </span>

            <div class="preview-kcal tabular-nums">
              <strong><app-ui-animated-number [value]="liveTargets().targetCalories" /></strong>
              <span>kcal / jour</span>
            </div>

            <div class="preview-chips tabular-nums">
              <span>BMR <strong>{{ liveTargets().bmr | number: '1.0-0' }}</strong></span>
              <span>TDEE <strong>{{ liveTargets().tdee | number: '1.0-0' }}</strong></span>
              <span class="bmi-chip">IMC <strong>{{ bmi().value | number: '1.1-1' }}</strong> · {{ bmi().label }}</span>
            </div>

            <div class="preview-rings">
              <app-macro-ring
                tone="protein"
                [size]="82"
                [strokeWidth]="6"
                [percent]="25"
                [valueText]="(liveTargets().proteinG | number: '1.0-0') + 'g'"
                subText="25%"
                label="Protéines"
              />
              <app-macro-ring
                tone="carbs"
                [size]="82"
                [strokeWidth]="6"
                [percent]="45"
                [valueText]="(liveTargets().carbsG | number: '1.0-0') + 'g'"
                subText="45%"
                label="Glucides"
              />
              <app-macro-ring
                tone="fat"
                [size]="82"
                [strokeWidth]="6"
                [percent]="30"
                [valueText]="(liveTargets().fatG | number: '1.0-0') + 'g'"
                subText="30%"
                label="Lipides"
              />
            </div>

            <div class="split-bar" aria-hidden="true">
              <span class="seg protein" style="width: 25%"></span>
              <span class="seg carbs" style="width: 45%"></span>
              <span class="seg fat" style="width: 30%"></span>
            </div>

            <p class="preview-note">
              Calcul basé sur l'équation de <strong>Mifflin-St Jeor</strong> (identique au backend).
              Cliquez sur <em>Enregistrer et appliquer</em> pour mettre à jour le Dashboard.
            </p>
          </aside>
        </app-ui-spotlight-card>
      </div>
    </div>
  `,
  styles: `
    .studio-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.92fr);
      gap: 1.2rem;
      align-items: start;
      animation: fadeSlideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;

      > * {
        min-width: 0;
      }

      @media (max-width: 920px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .builder-card {
      padding: 1.45rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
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

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }

    .field-box {
      display: flex;
      flex-direction: column;
      gap: 0.42rem;
    }

    .input-wrap {
      position: relative;
      display: flex;
      align-items: center;

      .in-ico {
        position: absolute;
        left: 13px;
        color: var(--text-muted);
        pointer-events: none;
      }

      input {
        width: 100%;
        padding: 0.62rem 0.9rem 0.62rem 2.35rem;
        border-radius: 12px;
        border: 1px solid var(--border-strong);
        background: var(--bg);
        color: var(--text);
        font-size: 0.88rem;
        font-weight: 500;
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;

        &:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-soft);
        }
      }
    }

    .sex-toggle {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 999px;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
    }

    .sex-pill {
      padding: 0.44rem 0.8rem;
      border-radius: 999px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;

      &:hover:not(.active) {
        color: var(--text);
      }

      &.active {
        background: var(--btn-primary-bg);
        color: var(--btn-primary-fg);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
      }
    }

    /* 3 Biometric tiles with sliders & steppers */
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
      border-radius: 16px;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      transition: border-color 0.2s ease;

      &:hover {
        border-color: var(--border-strong);
      }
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

    .step-btn {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font-size: 0.9rem;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s ease, transform 0.12s ease;

      &:hover:not(:disabled) {
        background: var(--surface-hover);
      }
      &:active:not(:disabled) {
        transform: scale(0.9);
      }
    }

    .bio-val {
      display: flex;
      align-items: baseline;
      gap: 0.28rem;

      strong {
        font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
        font-size: 1.55rem;
        font-weight: 800;
        line-height: 1.1;
      }
      span {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-muted);
      }
    }

    .bio-slider {
      width: 100%;
      height: 5px;
      appearance: none;
      border-radius: 999px;
      background: var(--surface-hover);
      outline: none;
      cursor: pointer;

      &::-webkit-slider-thumb {
        appearance: none;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--btn-primary-bg);
        border: 2px solid var(--bg);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
        cursor: pointer;
        transition: transform 0.15s ease;
      }

      &::-webkit-slider-thumb:hover {
        transform: scale(1.16);
      }
    }

    /* Activity & Goal selectable tiles */
    .section-block {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .activity-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0.48rem;

      @media (max-width: 700px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    .choice-tile {
      padding: 0.65rem 0.55rem;
      border-radius: 13px;
      border: 1px solid var(--border);
      background: var(--surface-subtle);
      color: var(--text);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      text-align: left;
      cursor: pointer;
      transition: border-color 0.18s ease, background 0.18s ease, transform 0.15s ease;

      strong {
        font-size: 0.78rem;
        font-weight: 700;
      }

      .choice-sub {
        font-size: 0.68rem;
        color: var(--text-muted);
      }

      .choice-factor {
        margin-top: 3px;
        font-size: 0.68rem;
        font-weight: 700;
        color: var(--text-muted);
      }

      &:hover:not(:disabled) {
        border-color: var(--border-strong);
        transform: translateY(-1px);
      }

      &.active {
        background: var(--btn-primary-bg);
        border-color: var(--btn-primary-bg);
        color: var(--btn-primary-fg);

        .choice-sub,
        .choice-factor {
          color: var(--btn-primary-fg);
          opacity: 0.76;
        }
      }
    }

    .goal-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.6rem;

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }

    .goal-tile {
      padding: 0.8rem 0.9rem;
      border-radius: 14px;
      border: 1px solid var(--border);
      background: var(--surface-subtle);
      color: var(--text);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.4rem;
      cursor: pointer;
      transition: border-color 0.18s ease, background 0.18s ease, transform 0.15s ease;

      strong {
        font-size: 0.84rem;
        font-weight: 700;
      }

      .goal-delta {
        padding: 0.16rem 0.55rem;
        border-radius: 999px;
        font-size: 0.72rem;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
        background: var(--surface);
        color: var(--text-muted);
      }

      &:hover:not(:disabled) {
        border-color: var(--border-strong);
        transform: translateY(-1px);
      }

      &.active.tone-coral {
        border-color: rgba(249, 115, 22, 0.55);
        background: var(--accent-soft);
        .goal-delta {
          background: var(--accent);
          color: #fff;
        }
      }

      &.active.tone-sage {
        border-color: rgba(52, 211, 153, 0.55);
        background: var(--primary-soft);
        .goal-delta {
          background: var(--primary);
          color: #052014;
        }
      }

      &.active.tone-sky {
        border-color: rgba(56, 189, 248, 0.55);
        background: rgba(56, 189, 248, 0.14);
        .goal-delta {
          background: var(--fat);
          color: #082032;
        }
      }
    }

    .builder-footer {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      flex-wrap: wrap;
      padding-top: 0.25rem;
    }

    .saved-inline {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--primary-text);
    }

    /* Right Sticky Live Preview Card */
    .preview-sticky {
      position: sticky;
      top: 1.25rem;
    }

    .preview-card {
      padding: 1.45rem 1.4rem;
      display: flex;
      flex-direction: column;
      gap: 1.05rem;
    }

    .preview-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--primary-text);
    }

    .preview-kcal {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;

      strong {
        font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
        font-size: 2.55rem;
        font-weight: 800;
        line-height: 1;
        letter-spacing: -0.04em;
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

      span {
        padding: 0.24rem 0.65rem;
        border-radius: 999px;
        font-size: 0.74rem;
        background: var(--surface-subtle);
        border: 1px solid var(--border);
        color: var(--text-muted);

        strong {
          color: var(--text);
        }
      }

      .bmi-chip strong {
        color: var(--accent-text);
      }
    }

    .preview-rings {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.5rem;
      justify-items: center;
      padding: 0.8rem 0.4rem;
      border-radius: 16px;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
    }

    .split-bar {
      height: 6px;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      gap: 2px;

      .seg.protein { background: var(--protein); }
      .seg.carbs { background: var(--carbs); }
      .seg.fat { background: var(--fat); }
    }

    .preview-note {
      margin: 0;
      font-size: 0.76rem;
      line-height: 1.45;
      color: var(--text-muted);
    }

    @media (max-width: 640px) {
      .builder-card,
      .preview-card {
        padding: 1.05rem;
      }

      .input-wrap input {
        font-size: 16px;
      }

      .preview-kcal strong {
        font-size: 2.1rem;
      }
    }
  `,
})
export class ProfileTdeeStudioComponent {
  readonly form = input.required<UpdateProfileRequest>();
  readonly saving = input<boolean>(false);
  readonly savedMessage = input<string | null>(null);

  readonly formChange = output<UpdateProfileRequest>();
  readonly save = output<void>();

  readonly icons = ITADAKI_ICONS;
  readonly activities = ACTIVITY_OPTIONS;
  readonly goals = GOAL_OPTIONS;

  // Tick local pour forcer la réévaluation du computed quand l'objet form est muté
  private readonly revision = signal(0);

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
