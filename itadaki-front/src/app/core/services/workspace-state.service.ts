import { computed, inject, Injectable, signal } from '@angular/core';

import { Dashboard, MealSummary } from '../models/itadaki.models';
import { ItadakiApiService } from './itadaki-api.service';

export interface MealGroup {
  label: string;
  items: MealSummary[];
}

@Injectable({ providedIn: 'root' })
export class WorkspaceStateService {
  private readonly api = inject(ItadakiApiService);

  readonly meals = signal<MealSummary[]>([]);
  readonly mealsLoading = signal(false);
  readonly todayBudget = signal<Dashboard | null>(null);
  readonly newChatTick = signal(0);

  startNewChat(): void {
    this.newChatTick.update((n) => n + 1);
  }

  readonly groupedMeals = computed<MealGroup[]>(() => {
    const list = this.meals();
    if (list.length === 0) {
      return [];
    }

    const now = new Date();
    const todayKey = toDateKey(now);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayKey = toDateKey(yesterday);
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);

    const today: MealSummary[] = [];
    const yest: MealSummary[] = [];
    const last7: MealSummary[] = [];
    const older: MealSummary[] = [];

    for (const meal of list) {
      const d = new Date(meal.eatenAt);
      const key = toDateKey(d);
      if (key === todayKey) {
        today.push(meal);
      } else if (key === yesterdayKey) {
        yest.push(meal);
      } else if (d >= weekAgo) {
        last7.push(meal);
      } else {
        older.push(meal);
      }
    }

    const groups: MealGroup[] = [];
    if (today.length) groups.push({ label: "Aujourd'hui", items: today });
    if (yest.length) groups.push({ label: 'Hier', items: yest });
    if (last7.length) groups.push({ label: '7 derniers jours', items: last7 });
    if (older.length) groups.push({ label: 'Plus ancien', items: older });
    return groups;
  });

  refreshAll(): void {
    this.refreshMeals();
    this.refreshBudget();
  }

  refreshMeals(): void {
    this.mealsLoading.set(true);
    this.api.listMeals().subscribe({
      next: (data) => {
        this.meals.set(data);
        this.mealsLoading.set(false);
      },
      error: () => {
        this.mealsLoading.set(false);
      },
    });
  }

  refreshBudget(): void {
    this.api.getDashboard(1).subscribe({
      next: (dash) => this.todayBudget.set(dash),
      error: () => {
        // Silently ignored in sidebar widget; active page displays errors
      },
    });
  }

  removeMeal(id: number): void {
    this.meals.update((list) => list.filter((m) => m.id !== id));
    this.refreshBudget();
  }
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
