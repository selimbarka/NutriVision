import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Dashboard, MealSummary, Profile } from '../../core/models/itadaki.models';
import { ThemeService } from '../../core/services/theme.service';
import { DashboardComponent } from './dashboard.component';
import { ProfileTdeeStudioComponent } from './profile-tdee-studio.component';

const SAMPLE_DASHBOARD: Dashboard = {
  today: '2026-12-09',
  targets: {
    bmr: 1680,
    tdee: 2400,
    targetCalories: 2400,
    targetCarbsG: 270,
    targetFatG: 80,
    targetProteinG: 150,
  },
  consumedCalories: 1200,
  consumedCarbsG: 135,
  consumedFatG: 40,
  consumedProteinG: 75,
  remainingCalories: 1200,
  remainingCarbsG: 135,
  remainingFatG: 40,
  remainingProteinG: 75,
  history: [
    { date: '2026-12-08', calories: 2100, carbsG: 240, fatG: 70, proteinG: 120, mealCount: 3 },
    { date: '2026-12-09', calories: 1200, carbsG: 135, fatG: 40, proteinG: 75, mealCount: 2 },
  ],
};

const SAMPLE_PROFILE: Profile = {
  id: 1,
  name: 'Selim',
  weightKg: 75,
  heightCm: 180,
  age: 23,
  sex: 'MALE',
  activityLevel: 'MODERATE',
  goal: 'MAINTAIN',
  targets: SAMPLE_DASHBOARD.targets,
};

const SAMPLE_MEALS: MealSummary[] = [
  {
    id: 1,
    imageUrl: '/api/meals/1/image',
    eatenAt: '2026-12-09T12:00:00',
    versionsCount: 2,
    currentAnalysis: {
      id: 10,
      version: 2,
      source: 'AI_REFINED',
      dishName: 'Poke Bowl Saumon',
      ingredients: [],
      carbsG: 50,
      fatG: 15,
      proteinG: 30,
      calories: 455,
      healthTip: 'Bon repas',
      userFeedback: null,
      analyzedAt: '2026-12-09T12:05:00',
    },
  },
  {
    id: 2,
    imageUrl: '/api/meals/2/image',
    eatenAt: '2026-12-08T19:00:00',
    versionsCount: 1,
    currentAnalysis: {
      id: 11,
      version: 1,
      source: 'AI_INITIAL',
      dishName: 'Risotto aux champignons',
      ingredients: [],
      carbsG: 60,
      fatG: 12,
      proteinG: 14,
      calories: 404,
      healthTip: 'Bon',
      userFeedback: null,
      analyzedAt: '2026-12-08T19:00:00',
    },
  },
];

describe('DashboardComponent', () => {
  let httpMock: HttpTestingController;
  let themeService: ThemeService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    themeService = TestBed.inject(ThemeService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads dashboard, profile, and meals on init, and builds Chart.js data for dark/light themes', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/dashboard?days=7').flush(SAMPLE_DASHBOARD);
    httpMock.expectOne('/api/profile').flush(SAMPLE_PROFILE);
    httpMock.expectOne('/api/meals').flush(SAMPLE_MEALS);
    fixture.detectChanges();

    expect(comp.loading()).toBeFalse();
    expect(comp.todayMealCount()).toBe(2);
    expect(comp.form.name).toBe('Selim');
    expect(comp.chartData().labels).toEqual(['08/12', '09/12']);
    expect(comp.chartData().datasets.length).toBe(2);

    themeService.theme.set('dark');
    expect(comp.chartOptions()?.plugins?.legend?.labels?.color).toBe('#94a3b8');
    themeService.theme.set('light');
    expect(comp.chartOptions()?.plugins?.legend?.labels?.color).toBe('#5c6d61');

    expect(comp.pct(1200, 2400)).toBe(50);
    expect(comp.pct(3000, 2400)).toBe(100);
    expect(comp.pct(500, 0)).toBe(0);
  });

  it('filters gallery meals by search query and deletes meal on confirmation', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/dashboard?days=7').flush(SAMPLE_DASHBOARD);
    httpMock.expectOne('/api/profile').flush(SAMPLE_PROFILE);
    httpMock.expectOne('/api/meals').flush(SAMPLE_MEALS);

    comp.activeTab.set('gallery');
    fixture.detectChanges();
    expect(comp.filteredMeals().length).toBe(2);

    comp.searchQuery.set('risotto');
    expect(comp.filteredMeals().map((m) => m.id)).toEqual([2]);

    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    comp.deleteMeal(2);
    expect(comp.deletingId()).toBeNull();

    confirmSpy.and.returnValue(true);
    comp.deleteMeal(2);
    httpMock.expectOne('/api/meals/2').flush(null);
    httpMock.expectOne('/api/dashboard?days=1').flush(SAMPLE_DASHBOARD);
    httpMock.expectOne('/api/dashboard?days=7').flush(SAMPLE_DASHBOARD);
    expect(comp.workspace.meals().map((m) => m.id)).toEqual([1]);

    // Error branch on delete
    comp.deleteMeal(1);
    httpMock.expectOne('/api/meals/1').flush({ detail: 'Suppression impossible' }, { status: 500, statusText: 'Error' });
    expect(comp.error()).toBe('Suppression impossible');
  });

  it('updates profile and refreshes TDEE targets or displays error on failure', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/dashboard?days=7').flush(SAMPLE_DASHBOARD);
    httpMock.expectOne('/api/profile').flush(SAMPLE_PROFILE);
    httpMock.expectOne('/api/meals').flush([]);

    comp.activeTab.set('profile');
    comp.form.goal = 'LOSE';
    comp.saveProfile();

    const putReq = httpMock.expectOne('/api/profile');
    expect(putReq.request.method).toBe('PUT');
    putReq.flush({ ...SAMPLE_PROFILE, targets: { ...SAMPLE_DASHBOARD.targets, targetCalories: 2000 } });
    httpMock.expectOne('/api/dashboard?days=7').flush(SAMPLE_DASHBOARD);
    httpMock.expectOne('/api/dashboard?days=1').flush(SAMPLE_DASHBOARD);

    expect(comp.profileMessage()).toContain('2000 kcal/jour');

    comp.saveProfile();
    httpMock.expectOne('/api/profile').flush({ detail: 'Poids invalide' }, { status: 400, statusText: 'Bad Request' });
    expect(comp.error()).toBe('Poids invalide');
  });

  it('displays formatted error when initial dashboard load fails', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/dashboard?days=7').flush({}, { status: 0, statusText: 'Unknown Error' });
    httpMock.expectOne('/api/profile').flush(SAMPLE_PROFILE);
    httpMock.expectOne('/api/meals').flush([]);

    expect(comp.loading()).toBeFalse();
    expect(comp.error()).toContain('Serveur injoignable');
  });

  it('computes live Mifflin-St Jeor BMR/TDEE, BMI and handles steppers in ProfileTdeeStudioComponent', () => {
    const fixture = TestBed.createComponent(ProfileTdeeStudioComponent);
    const comp = fixture.componentInstance;
    const emitted: unknown[] = [];
    comp.formChange.subscribe((next) => emitted.push(next));

    fixture.componentRef.setInput('form', {
      name: 'Selim',
      weightKg: 70,
      heightCm: 175,
      age: 25,
      sex: 'MALE',
      activityLevel: 'MODERATE',
      goal: 'MAINTAIN',
    });
    fixture.detectChanges();

    expect(comp.liveTargets().bmr).toBe(1674);
    expect(comp.liveTargets().tdee).toBe(2594);
    expect(comp.liveTargets().targetCalories).toBe(2594);
    expect(comp.bmi().label).toBe('Normal');

    comp.step('weightKg', 0.5, 20, 350);
    expect(emitted.length).toBe(1);
    expect((emitted[0] as { weightKg: number }).weightKg).toBe(70.5);
  });
});
