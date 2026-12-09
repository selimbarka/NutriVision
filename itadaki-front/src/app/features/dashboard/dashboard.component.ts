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
  Sex,
  UpdateProfileRequest,
} from '../../core/models/itadaki.models';
import { ItadakiApiService } from '../../core/services/itadaki-api.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { formatHttpError } from '../../core/utils/http-error.util';
import { MacroRingComponent } from '../../shared/components/macro-ring.component';
import { SourceBadgeComponent } from '../../shared/components/source-badge.component';

type DashboardTab = 'overview' | 'gallery' | 'profile';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    BaseChartDirective,
    SourceBadgeComponent,
    MacroRingComponent,
  ],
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
              <!-- Hero Today's Progress Card (Circular Glow Ring + Luminous Macro Bars) -->
              <section class="card hero-progress-card">
                <div class="hero-left">
                  <span class="hero-kicker">
                    <span class="kicker-bars" aria-hidden="true"><i></i><i></i><i></i></span>
                    PROGRESSION DU JOUR
                  </span>
                  <div class="hero-kcal-big">
                    <strong>{{ d.consumedCalories | number: '1.0-0' }}</strong>
                    <span>/ {{ d.targets.targetCalories | number: '1.0-0' }} kcal</span>
                  </div>
                  <p class="hero-remaining">
                    {{ d.remainingCalories | number: '1.0-0' }} kcal restantes · {{ todayMealCount() }} repas aujourd'hui
                  </p>
                  <div class="hero-meta-chips">
                    <span>BMR {{ d.targets.bmr | number: '1.0-0' }} kcal</span>
                    <span>TDEE {{ d.targets.tdee | number: '1.0-0' }} kcal</span>
                  </div>
                </div>

                <div class="hero-ring-center">
                  <app-macro-ring
                    tone="kcal"
                    [size]="148"
                    [strokeWidth]="10"
                    [percent]="pct(d.consumedCalories, d.targets.targetCalories)"
                    [valueText]="pct(d.consumedCalories, d.targets.targetCalories) + '%'"
                    subText="objectif"
                  />
                </div>

                <div class="hero-right">
                  <div class="macro-bars">
                    <div class="macro-row">
                      <span class="macro-name protein">Protéines</span>
                      <div class="bar"><div class="fill protein" [style.width.%]="pct(d.consumedProteinG, d.targets.targetProteinG)"></div></div>
                      <span class="macro-nums">{{ d.consumedProteinG | number: '1.0-0' }} / {{ d.targets.targetProteinG | number: '1.0-0' }} g</span>
                    </div>
                    <div class="macro-row">
                      <span class="macro-name carbs">Glucides</span>
                      <div class="bar"><div class="fill carbs" [style.width.%]="pct(d.consumedCarbsG, d.targets.targetCarbsG)"></div></div>
                      <span class="macro-nums">{{ d.consumedCarbsG | number: '1.0-0' }} / {{ d.targets.targetCarbsG | number: '1.0-0' }} g</span>
                    </div>
                    <div class="macro-row">
                      <span class="macro-name fat">Lipides</span>
                      <div class="bar"><div class="fill fat" [style.width.%]="pct(d.consumedFatG, d.targets.targetFatG)"></div></div>
                      <span class="macro-nums">{{ d.consumedFatG | number: '1.0-0' }} / {{ d.targets.targetFatG | number: '1.0-0' }} g</span>
                    </div>
                  </div>

                  <div class="hero-ctas">
                    <button type="button" class="btn btn-secondary" (click)="activeTab.set('profile')">
                      ⚙️ Ajuster TDEE
                    </button>
                    <a class="btn btn-primary glow-cta" routerLink="/chat">
                      📷 Scanner un plat
                    </a>
                  </div>
                </div>
              </section>

              <!-- 4 Anneaux circulaires de répartition + Dernier repas scanné -->
              <section class="overview-split">
                <div class="card rings-panel">
                  <h2>Objectifs macros en anneaux</h2>
                  <div class="dash-rings-grid">
                    <app-macro-ring
                      tone="kcal"
                      [size]="86"
                      [strokeWidth]="7"
                      [percent]="pct(d.consumedCalories, d.targets.targetCalories)"
                      [valueText]="(d.consumedCalories | number: '1.0-0') ?? '0'"
                      subText="kcal"
                      label="Calories"
                    />
                    <app-macro-ring
                      tone="protein"
                      [size]="86"
                      [strokeWidth]="7"
                      [percent]="pct(d.consumedProteinG, d.targets.targetProteinG)"
                      [valueText]="((d.consumedProteinG | number: '1.0-0') ?? '0') + 'g'"
                      [subText]="pct(d.consumedProteinG, d.targets.targetProteinG) + '%'"
                      label="Protéines"
                    />
                    <app-macro-ring
                      tone="carbs"
                      [size]="86"
                      [strokeWidth]="7"
                      [percent]="pct(d.consumedCarbsG, d.targets.targetCarbsG)"
                      [valueText]="((d.consumedCarbsG | number: '1.0-0') ?? '0') + 'g'"
                      [subText]="pct(d.consumedCarbsG, d.targets.targetCarbsG) + '%'"
                      label="Glucides"
                    />
                    <app-macro-ring
                      tone="fat"
                      [size]="86"
                      [strokeWidth]="7"
                      [percent]="pct(d.consumedFatG, d.targets.targetFatG)"
                      [valueText]="((d.consumedFatG | number: '1.0-0') ?? '0') + 'g'"
                      [subText]="pct(d.consumedFatG, d.targets.targetFatG) + '%'"
                      label="Lipides"
                    />
                  </div>
                </div>

                @if (workspace.meals()[0]; as latestMeal) {
                  @if (latestMeal.currentAnalysis; as latest) {
                    <a class="card latest-meal-card" [routerLink]="['/chat', latestMeal.id]">
                      <div class="latest-thumb">
                        <img [src]="latestMeal.imageUrl" [alt]="latest.dishName" />
                      </div>
                      <div class="latest-info">
                        <span class="latest-kicker">DERNIER REPAS · {{ latestMeal.eatenAt | date: 'dd/MM · HH:mm' }}</span>
                        <h3>{{ latest.dishName }}</h3>
                        <p class="latest-kcal">{{ latest.calories | number: '1.0-0' }} kcal</p>
                        <div class="latest-pills">
                          <span class="protein"><strong>{{ latest.proteinG | number: '1.0-0' }}g</strong> Prot</span>
                          <span class="carbs"><strong>{{ latest.carbsG | number: '1.0-0' }}g</strong> Gluc</span>
                          <span class="fat"><strong>{{ latest.fatG | number: '1.0-0' }}g</strong> Lip</span>
                        </div>
                      </div>
                      <span class="latest-chevron" aria-hidden="true">›</span>
                    </a>
                  }
                }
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
      grid-template-columns: minmax(0, 1fr);
      gap: 1.2rem;

      > * {
        min-width: 0;
      }
    }
    h2 {
      margin: 0 0 1rem;
      font-size: 1.12rem;
    }
    .sub {
      margin: -0.6rem 0 1.2rem;
      font-size: 0.88rem;
    }
    /* Hero Today's Progress Card */
    .hero-progress-card {
      position: relative;
      overflow: hidden;
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) auto minmax(0, 1.25fr);
      align-items: center;
      gap: 1.5rem;
      padding: 1.5rem 1.6rem;
      box-shadow: var(--card-glow);
      background:
        radial-gradient(circle at 46% 50%, var(--aurora-sage), transparent 55%),
        radial-gradient(circle at 92% 10%, var(--aurora-orange), transparent 48%),
        var(--surface);
      animation: fadeSlideUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;

      @media (max-width: 860px) {
        grid-template-columns: minmax(0, 1fr);
        text-align: center;
      }

      > * {
        min-width: 0;
      }
    }
    .hero-left {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .hero-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--primary-text);

      @media (max-width: 860px) {
        justify-content: center;
      }
    }
    .kicker-bars {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;
      height: 11px;

      i {
        width: 3px;
        border-radius: 2px;
        background: var(--primary);
      }
      i:nth-child(1) { height: 5px; }
      i:nth-child(2) { height: 8px; }
      i:nth-child(3) { height: 11px; }
    }
    .hero-kcal-big {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;
      flex-wrap: wrap;

      @media (max-width: 860px) {
        justify-content: center;
      }

      strong {
        font-size: 2.35rem;
        line-height: 1.05;
        letter-spacing: -0.04em;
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
      margin-top: 0.25rem;

      @media (max-width: 860px) {
        justify-content: center;
      }

      span {
        padding: 0.2rem 0.6rem;
        border-radius: 999px;
        font-size: 0.73rem;
        font-weight: 600;
        background: var(--surface-subtle);
        border: 1px solid var(--border);
        color: var(--text-muted);
      }
    }
    .hero-ring-center {
      display: flex;
      justify-content: center;
    }
    .hero-right {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .macro-bars {
      display: grid;
      gap: 0.7rem;
    }
    .macro-row {
      display: grid;
      grid-template-columns: 74px minmax(0, 1fr) 82px;
      align-items: center;
      gap: 0.65rem;
      font-size: 0.8rem;
      text-align: left;
    }
    .macro-name {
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
      display: flex;
      gap: 0.6rem;
      flex-wrap: wrap;

      .btn {
        flex: 1;
        min-width: 135px;
      }
    }
    .glow-cta {
      box-shadow: 0 6px 20px rgba(34, 197, 94, 0.35);
    }
    .overview-split {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 1.1rem;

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
    .latest-meal-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1.1rem 1.2rem;
      box-shadow: var(--card-glow);
      transition: transform 0.2s ease, border-color 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        border-color: var(--accent);
      }
    }
    .latest-thumb {
      width: 92px;
      height: 92px;
      border-radius: 16px;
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
      gap: 0.22rem;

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
      font-size: 0.88rem;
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
      font-size: 1.5rem;
      color: var(--text-muted);
    }
    .primary {
      color: var(--primary);
    }
    .tiny {
      font-size: 0.78rem;
    }
    .bar {
      height: 8px;
      border-radius: 999px;
      background: var(--surface-hover);
      overflow: hidden;
    }
    .fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);

      &.carbs {
        background: linear-gradient(90deg, #fbbf24, #f97316);
      }
      &.fat {
        background: linear-gradient(90deg, #38bdf8, #818cf8);
      }
      &.protein {
        background: linear-gradient(90deg, #fb7185, #f97316);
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
      .hero-progress-card {
        padding: 1.1rem 1rem;
        gap: 1.1rem;
      }
      .hero-kcal-big strong {
        font-size: 1.85rem;
      }
      .hero-ctas {
        flex-direction: column;

        .btn {
          width: 100%;
          min-width: 0;
        }
      }
      .macro-row {
        grid-template-columns: 64px minmax(0, 1fr) 70px;
        gap: 0.4rem;
      }
      .latest-meal-card {
        padding: 0.9rem;
        gap: 0.75rem;
      }
      .latest-thumb {
        width: 64px;
        height: 64px;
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
