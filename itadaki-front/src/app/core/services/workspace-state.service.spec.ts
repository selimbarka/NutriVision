import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Dashboard, MealSummary } from '../models/itadaki.models';
import { WorkspaceStateService } from './workspace-state.service';

describe('WorkspaceStateService', () => {
  let service: WorkspaceStateService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(WorkspaceStateService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('groups meals by today, yesterday, last 7 days, and older', () => {
    expect(service.groupedMeals()).toEqual([]);

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const threeDaysAgo = new Date(now);
    threeDaysAgo.setDate(now.getDate() - 3);
    const twentyDaysAgo = new Date(now);
    twentyDaysAgo.setDate(now.getDate() - 20);

    const makeMeal = (id: number, d: Date): MealSummary => ({
      id,
      imageUrl: `/api/meals/${id}/image`,
      eatenAt: d.toISOString(),
      versionsCount: 1,
      currentAnalysis: null,
    });

    service.meals.set([
      makeMeal(1, now),
      makeMeal(2, yesterday),
      makeMeal(3, threeDaysAgo),
      makeMeal(4, twentyDaysAgo),
    ]);

    const groups = service.groupedMeals();
    expect(groups.map((g) => g.label)).toEqual(["Aujourd'hui", 'Hier', '7 derniers jours', 'Plus ancien']);
    expect(groups[0].items[0].id).toBe(1);
    expect(groups[3].items[0].id).toBe(4);
  });

  it('refreshes meals and budget, handles errors, increments newChatTick, and removes meals', () => {
    expect(service.newChatTick()).toBe(0);
    service.startNewChat();
    expect(service.newChatTick()).toBe(1);

    service.refreshAll();
    expect(service.mealsLoading()).toBeTrue();

    const mealsReq = httpMock.expectOne('/api/meals');
    mealsReq.flush([{ id: 10, imageUrl: '/api/meals/10/image', eatenAt: new Date().toISOString(), versionsCount: 1, currentAnalysis: null }]);
    expect(service.mealsLoading()).toBeFalse();
    expect(service.meals().length).toBe(1);

    const dashReq = httpMock.expectOne('/api/dashboard?days=1');
    dashReq.flush({ consumedCalories: 500 } as Dashboard);
    expect(service.todayBudget()?.consumedCalories).toBe(500);

    service.removeMeal(10);
    expect(service.meals()).toEqual([]);
    httpMock.expectOne('/api/dashboard?days=1').error(new ProgressEvent('network'));

    service.refreshMeals();
    httpMock.expectOne('/api/meals').error(new ProgressEvent('network'));
    expect(service.mealsLoading()).toBeFalse();
  });
});
