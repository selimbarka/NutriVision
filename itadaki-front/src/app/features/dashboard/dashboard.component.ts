import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TuiButton, TuiIcon, TuiInput } from '@taiga-ui/core';
import { TuiBadge, TuiProgress, TuiSegmented } from '@taiga-ui/kit';
import { TuiCardLarge } from '@taiga-ui/layout';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';

import {
  ActivityLevel,
  Dashboard,
  NutritionGoal,
  Sex,
  UpdateProfileRequest,
} from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';
import { ProfileTdeeStudioComponent } from './profile-tdee-studio.component';

type DashboardTab = 'overview' | 'gallery' | 'profile';
const TAB_ORDER: DashboardTab[] = ['overview', 'gallery', 'profile'];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    BaseChartDirective,
    TuiBadge,
    TuiButton,
    TuiCardLarge,
    TuiIcon,
    TuiProgress,
    TuiSegmented,
    TuiInput,
    SourceBadgeComponent,
    ProfileTdeeStudioComponent,
  ],
  providers: [provideCharts(withDefaultRegisterables())],
  template: `
    <div class="dash-page">
      <header class="dash-header">
        <div>
          <h1>Dashboard & Suivi</h1>
          <p class="muted">Suivi journalier vs objectif TDEE, courbe 7 jours, galerie des repas et profil.</p>
        </div>
        <a tuiButton appearance="primary" size="m" iconStart="@tui.plus" routerLink="/chat">
          Nouveau scan
        </a>
      </header>

      <!-- Taiga UI Official Segmented Control -->
      <tui-segmented
        size="m"
        [activeItemIndex]="activeTabIndex()"
        (activeItemIndexChange)="setTabByIndex($event)"
        class="dash-segmented"
      >
        <button type="button">
          <tui-icon icon="@tui.bar-chart" [style.font-size.rem]="0.95" />
          Vue d'ensemble
        </button>
        <button type="button">
          <tui-icon icon="@tui.image" [style.font-size.rem]="0.95" />
          Galerie
          <span tuiBadge size="s" appearance="neutral">{{ workspace.meals().length }}</span>
        </button>
        <button type="button">
          <tui-icon icon="@tui.sliders" [style.font-size.rem]="0.95" />
          Profil & TDEE
        </button>
      </tui-segmented>

      @if (loading()) {
        <div tuiCardLarge appearance="floating" class="muted">Chargement du dashboard…</div>
      } @else if (error()) {
        <div class="alert-error" role="alert">{{ error() }}</div>
      } @else {
        @if (activeTab() === 'overview') {
          @if (dashboard(); as d) {
            <div class="stack">
              <!-- Taiga UI Official Hero Card -->
              <section tuiCardLarge appearance="floating" class="hero-progress-card">
                <div class="hero-left">
                  <span tuiBadge size="s" appearance="positive">PROGRESSION DU JOUR</span>
                  <div class="hero-kcal-big tabular-nums">
                    <strong>{{ d.consumedCalories | number: '1.0-0' }}</strong>
                    <span>/ {{ d.targets.targetCalories | number: '1.0-0' }} kcal</span>
                  </div>
                  <p class="hero-remaining tabular-nums">
                    {{ d.remainingCalories | number: '1.0-0' }} kcal restantes · {{ todayMealCount() }} repas aujourd'hui
                  </p>
                  <div class="hero-meta-chips tabular-nums">
                    <span tuiBadge size="s" appearance="neutral">BMR {{ d.targets.bmr | number: '1.0-0' }} kcal</span>
                    <span tuiBadge size="s" appearance="neutral">TDEE {{ d.targets.tdee | number: '1.0-0' }} kcal</span>
                  </div>
                </div>

                <div class="hero-ring-center">
                  <label tuiProgressLabel class="hero-progress-label">
                    <strong class="tabular-nums ring-big-val">{{ pct(d.consumedCalories, d.targets.targetCalories) }}%</strong>
                    <span class="ring-big-sub">objectif</span>
                    <tui-progress-circle
                      size="xxl"
                      [max]="100"
                      [value]="pct(d.consumedCalories, d.targets.targetCalories)"
                      color="var(--primary)"
                    />
                  </label>
                </div>

                <div class="hero-right">
                  <div class="macro-bars">
                    <div class="macro-row">
                      <span class="macro-name protein">
                        <tui-icon icon="@tui.flame" [style.font-size.rem]="0.9" />
                        Protéines
                      </span>
                      <progress
                        tuiProgressBar
                        size="m"
                        [max]="100"
                        [value]="pct(d.consumedProteinG, d.targets.targetProteinG)"
                        [style.color]="'var(--protein)'"
                      ></progress>
                      <span class="macro-nums tabular-nums">{{ d.consumedProteinG | number: '1.0-0' }} / {{ d.targets.targetProteinG | number: '1.0-0' }} g</span>
                    </div>

                    <div class="macro-row">
                      <span class="macro-name carbs">
                        <tui-icon icon="@tui.wheat" [style.font-size.rem]="0.9" />
                        Glucides
                      </span>
                      <progress
                        tuiProgressBar
                        size="m"
                        [max]="100"
                        [value]="pct(d.consumedCarbsG, d.targets.targetCarbsG)"
                        [style.color]="'var(--carbs)'"
                      ></progress>
                      <span class="macro-nums tabular-nums">{{ d.consumedCarbsG | number: '1.0-0' }} / {{ d.targets.targetCarbsG | number: '1.0-0' }} g</span>
                    </div>

                    <div class="macro-row">
                      <span class="macro-name fat">
                        <tui-icon icon="@tui.droplets" [style.font-size.rem]="0.9" />
                        Lipides
                      </span>
                      <progress
                        tuiProgressBar
                        size="m"
                        [max]="100"
                        [value]="pct(d.consumedFatG, d.targets.targetFatG)"
                        [style.color]="'var(--fat)'"
                      ></progress>
                      <span class="macro-nums tabular-nums">{{ d.consumedFatG | number: '1.0-0' }} / {{ d.targets.targetFatG | number: '1.0-0' }} g</span>
                    </div>
                  </div>

                  <div class="hero-ctas">
                    <button
                      tuiButton
                      type="button"
                      appearance="secondary-grayscale"
                      size="m"
                      iconStart="@tui.sliders"
                      (click)="activeTab.set('profile')"
                    >
                      Ajuster TDEE
                    </button>
                    <a
                      tuiButton
                      appearance="primary"
                      size="m"
                      iconStart="@tui.camera"
                      routerLink="/chat"
                    >
                      Scanner un plat
                    </a>
                  </div>
                </div>
              </section>

              <!-- 4 Taiga Progress Circles + Dernier repas -->
              <section class="overview-split">
                <section tuiCardLarge="compact" appearance="floating" class="rings-panel">
                  <h2>Objectifs macros en anneaux</h2>
                  <div class="dash-rings-grid">
                    <div class="tui-ring-item">
                      <label tuiProgressLabel>
                        <strong class="tabular-nums">{{ d.consumedCalories | number: '1.0-0' }}</strong>
                        <tui-progress-circle size="xl" [max]="100" [value]="pct(d.consumedCalories, d.targets.targetCalories)" color="var(--primary)" />
                      </label>
                      <span class="ring-caption">Calories</span>
                    </div>
                    <div class="tui-ring-item">
                      <label tuiProgressLabel>
                        <strong class="tabular-nums">{{ d.consumedProteinG | number: '1.0-0' }}g</strong>
                        <tui-progress-circle size="xl" [max]="100" [value]="pct(d.consumedProteinG, d.targets.targetProteinG)" color="var(--protein)" />
                      </label>
                      <span class="ring-caption">Protéines</span>
                    </div>
                    <div class="tui-ring-item">
                      <label tuiProgressLabel>
                        <strong class="tabular-nums">{{ d.consumedCarbsG | number: '1.0-0' }}g</strong>
                        <tui-progress-circle size="xl" [max]="100" [value]="pct(d.consumedCarbsG, d.targets.targetCarbsG)" color="var(--carbs)" />
                      </label>
                      <span class="ring-caption">Glucides</span>
                    </div>
                    <div class="tui-ring-item">
                      <label tuiProgressLabel>
                        <strong class="tabular-nums">{{ d.consumedFatG | number: '1.0-0' }}g</strong>
                        <tui-progress-circle size="xl" [max]="100" [value]="pct(d.consumedFatG, d.targets.targetFatG)" color="var(--fat)" />
                      </label>
                      <span class="ring-caption">Lipides</span>
                    </div>
                  </div>
                </section>

                @if (workspace.meals()[0]; as latestMeal) {
                  @if (latestMeal.currentAnalysis; as latest) {
                    <a tuiCardLarge="compact" appearance="floating" class="latest-meal-card" [routerLink]="['/chat', latestMeal.id]">
                      <div class="latest-thumb">
                        <img [src]="latestMeal.imageUrl" [alt]="latest.dishName" />
                      </div>
                      <div class="latest-info">
                        <span class="latest-kicker">DERNIER REPAS · {{ latestMeal.eatenAt | date: 'dd/MM · HH:mm' }}</span>
                        <h3>{{ latest.dishName }}</h3>
                        <p class="latest-kcal tabular-nums">{{ latest.calories | number: '1.0-0' }} kcal</p>
                        <div class="latest-pills tabular-nums">
                          <span class="protein"><strong>{{ latest.proteinG | number: '1.0-0' }}g</strong> Prot</span>
                          <span class="carbs"><strong>{{ latest.carbsG | number: '1.0-0' }}g</strong> Gluc</span>
                          <span class="fat"><strong>{{ latest.fatG | number: '1.0-0' }}g</strong> Lip</span>
                        </div>
                      </div>
                      <tui-icon class="latest-chevron" icon="@tui.chevron-right" />
                    </a>
                  }
                }
              </section>

              <section tuiCardLarge="compact" appearance="floating">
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
              <tui-textfield iconStart="@tui.search">
                <input
                  tuiInput
                  type="search"
                  [ngModel]="searchQuery()"
                  (ngModelChange)="searchQuery.set($event)"
                  placeholder="Rechercher un plat dans l'historique…"
                />
              </tui-textfield>
            </div>

            @if (filteredMeals().length === 0) {
              <div tuiCardLarge appearance="floating" class="empty">
                <p class="muted">Aucun repas correspondant.</p>
                <a tuiButton appearance="primary" size="m" iconStart="@tui.camera" routerLink="/chat">
                  Scanner un plat
                </a>
              </div>
            } @else {
              <div class="gallery-grid">
                @for (meal of filteredMeals(); track meal.id) {
                  @let a = meal.currentAnalysis;
                  <article tuiCardLarge="compact" appearance="floating" class="meal-card">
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
                        <div class="meal-macros tabular-nums">
                          <strong class="primary">{{ a.calories | number: '1.0-0' }} kcal</strong>
                          <span>P {{ a.proteinG | number: '1.0-0' }}g</span>
                          <span>G {{ a.carbsG | number: '1.0-0' }}g</span>
                          <span>L {{ a.fatG | number: '1.0-0' }}g</span>
                        </div>
                      }
                      <div class="meal-actions">
                        <a
                          tuiButton
                          appearance="secondary-grayscale"
                          size="s"
                          iconStart="@tui.message-square"
                          [routerLink]="['/chat', meal.id]"
                        >
                          Ouvrir
                        </a>
                        <button
                          tuiButton
                          type="button"
                          appearance="destructive"
                          size="s"
                          iconStart="@tui.trash-2"
                          [disabled]="deletingId() === meal.id"
                          (click)="deleteMeal(meal.id)"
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
          <app-profile-tdee-studio
            [form]="form"
            [saving]="savingProfile()"
            [savedMessage]="profileMessage()"
            (formChange)="form = $event"
            (save)="saveProfile()"
          />
        }
      }
    </div>
  `,
  styles: `
    .dash-page {
      max-width: 1040px;
      width: 100%;
      margin: 0 auto;
      padding: 1.75rem 1.25rem 3rem;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1.25rem;

      > * {
        min-width: 0;
      }
    }
    .dash-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;

      h1 {
        margin: 0;
        font-size: 1.6rem;
        font-weight: 800;
      }
      p {
        margin: 0.2rem 0 0;
        font-size: 0.9rem;
      }
    }
    .dash-segmented {
      width: fit-content;
      max-width: 100%;
    }
    .stack {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1.2rem;

      > * {
        min-width: 0;
      }
    }
    h2 {
      margin: 0 0 1rem;
      font-size: 1.1rem;
      font-weight: 700;
    }

    .hero-progress-card {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) auto minmax(0, 1.25fr);
      align-items: center;
      gap: 1.5rem;
      animation: fadeSlideUp 0.35s ease both;

      > * {
        min-width: 0;
      }

      @media (max-width: 860px) {
        grid-template-columns: minmax(0, 1fr);
        text-align: center;
      }
    }
    .hero-left {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.45rem;

      @media (max-width: 860px) {
        align-items: center;
      }
    }
    .hero-kcal-big {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;
      flex-wrap: wrap;

      strong {
        font-size: 2.4rem;
        font-weight: 800;
        line-height: 1.05;
        color: var(--primary);
      }
      span {
        font-size: 1.05rem;
        font-weight: 600;
        color: var(--text-muted);
      }
    }
    .hero-remaining {
      margin: 0;
      font-size: 0.85rem;
      color: var(--text-muted);
    }
    .hero-meta-chips {
      display: flex;
      gap: 0.45rem;
      flex-wrap: wrap;
      margin-top: 0.15rem;
    }
    .hero-ring-center {
      display: flex;
      justify-content: center;
    }
    .hero-progress-label {
      --tui-thickness: 0.65rem;
    }
    .ring-big-val {
      font-size: 1.65rem;
      font-weight: 800;
      line-height: 1.1;
    }
    .ring-big-sub {
      font-size: 0.72rem;
      color: var(--text-muted);
    }
    .hero-right {
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
    }
    .macro-bars {
      display: grid;
      gap: 0.75rem;
    }
    .macro-row {
      display: grid;
      grid-template-columns: 94px minmax(0, 1fr) 82px;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.8rem;
      text-align: left;
    }
    .macro-name {
      display: inline-flex;
      align-items: center;
      gap: 0.38rem;
      font-weight: 600;

      &.protein { color: var(--protein); }
      &.carbs { color: var(--carbs); }
      &.fat { color: var(--fat); }
    }
    .macro-nums {
      text-align: right;
      font-weight: 600;
      font-size: 0.76rem;
      color: var(--text-muted);
      white-space: nowrap;
    }
    .hero-ctas {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.65rem;
    }

    .overview-split {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 1.15rem;

      > * {
        min-width: 0;
      }

      @media (max-width: 820px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .dash-rings-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.75rem;
      justify-items: center;

      @media (max-width: 520px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .tui-ring-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
    }
    .ring-caption {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
    }
    .latest-meal-card {
      height: 100%;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 1rem;
    }
    .latest-thumb {
      width: 92px;
      height: 92px;
      border-radius: 0.85rem;
      overflow: hidden;
      flex-shrink: 0;
      border: 1px solid var(--border);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
    }
    .latest-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;

      h3 {
        margin: 0;
        font-size: 1.05rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
    .latest-kicker {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--accent-text);
    }
    .latest-kcal {
      margin: 0;
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--primary);
    }
    .latest-pills {
      display: flex;
      gap: 0.65rem;
      flex-wrap: wrap;
      font-size: 0.76rem;
      color: var(--text-muted);

      .protein strong { color: var(--protein); }
      .carbs strong { color: var(--carbs); }
      .fat strong { color: var(--fat); }
    }
    .latest-chevron {
      color: var(--text-muted);
      flex-shrink: 0;
    }
    .primary {
      color: var(--primary);
    }
    .tiny {
      font-size: 0.78rem;
    }
    .chart-wrap {
      height: 290px;
      position: relative;
    }

    .search-bar {
      max-width: 460px;
      width: 100%;

      tui-textfield {
        width: 100%;
      }
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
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
      top: 0.65rem;
      right: 0.65rem;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      background: rgba(9, 10, 13, 0.8);
      color: #fff;
    }
    .meal-body {
      padding: 1rem 1.1rem 1.1rem;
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
    }
    .meal-macros {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      font-size: 0.83rem;
      color: var(--text-muted);
    }
    .meal-actions {
      margin-top: auto;
      padding-top: 0.6rem;
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .empty {
      text-align: center;
      padding: 2.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.85rem;
    }

    @media (max-width: 640px) {
      .dash-page {
        padding: 1rem 0.8rem max(2rem, env(safe-area-inset-bottom));
        gap: 1rem;
      }
      .dash-header h1 {
        font-size: 1.35rem;
      }
      .hero-kcal-big strong {
        font-size: 1.9rem;
      }
      .hero-ctas {
        grid-template-columns: 1fr;
      }
      .macro-row {
        grid-template-columns: 84px minmax(0, 1fr) 72px;
        gap: 0.4rem;
      }
      .latest-thumb {
        width: 66px;
        height: 66px;
      }
      .chart-wrap {
        height: 230px;
      }
      .search-bar {
        max-width: 100%;
      }
      .gallery-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);
  private readonly themeService = inject(ThemeService);
  readonly workspace = inject(WorkspaceStateService);

  readonly activeTab = signal<DashboardTab>('overview');
  readonly activeTabIndex = computed(() => TAB_ORDER.indexOf(this.activeTab()));

  readonly dashboard = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly savingProfile = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  readonly profileMessage = signal<string | null>(null);
  readonly searchQuery = signal('');

  form: UpdateProfileRequest = {
    name: 'Utilisateur NutriVision',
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
    const gridColor = dark ? 'rgba(255,255,255,0.07)' : 'rgba(27,31,59,0.08)';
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
          borderColor: '#34d399',
          backgroundColor: 'rgba(52, 211, 153, 0.14)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#34d399',
        },
        {
          label: 'Objectif TDEE (kcal)',
          data: d.history.map(() => d.targets.targetCalories),
          borderColor: '#f97316',
          borderDash: [6, 6],
          fill: false,
          pointRadius: 0,
        },
      ],
    };
  });

  setTabByIndex(idx: number): void {
    const next = TAB_ORDER[idx];
    if (next) {
      this.activeTab.set(next);
    }
  }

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
