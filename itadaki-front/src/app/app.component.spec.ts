import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTaiga } from '@taiga-ui/core';

import { AppComponent } from './app.component';
import { Dashboard } from './core/models/itadaki.models';

describe('AppComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), ...provideTaiga()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the app shell with sidebar and load workspace on init', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    httpMock.expectOne('/api/meals').flush([]);
    httpMock.expectOne('/api/dashboard?days=1').flush(null);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand-text')?.textContent).toContain('NutriVision');
    expect(compiled.querySelectorAll('.primary-nav a').length).toBe(2);
  });

  it('should toggle dark/light theme and sidebar/mobile drawer states', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    const initialTheme = app.themeService.theme();
    app.themeService.toggle();
    expect(app.themeService.theme()).not.toEqual(initialTheme);

    expect(app.sidebarOpen()).toBeTrue();
    app.toggleSidebar();
    expect(app.sidebarOpen()).toBeFalse();

    expect(app.mobileOpen()).toBeFalse();
    app.toggleMobile();
    expect(app.mobileOpen()).toBeTrue();
    app.closeMobile();
    expect(app.mobileOpen()).toBeFalse();
  });

  it('computes budgetPercent safely with null, zero target, and clamping at 100', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    expect(app.budgetPercent()).toBe(0);

    app.workspace.todayBudget.set({
      consumedCalories: 500,
      targets: { targetCalories: 0 },
    } as Dashboard);
    expect(app.budgetPercent()).toBe(0);

    app.workspace.todayBudget.set({
      consumedCalories: 1000,
      targets: { targetCalories: 2000 },
    } as Dashboard);
    expect(app.budgetPercent()).toBe(50);

    app.workspace.todayBudget.set({
      consumedCalories: 3200,
      targets: { targetCalories: 2000 },
    } as Dashboard);
    expect(app.budgetPercent()).toBe(100);
  });

  it('deletes a meal from sidebar only when confirmed and redirects if active', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const event = new MouseEvent('click');
    spyOn(event, 'preventDefault');
    spyOn(event, 'stopPropagation');
    const navSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);
    spyOnProperty(router, 'url', 'get').and.returnValue('/chat/7');

    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    app.deleteMealFromSidebar(event, 7);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(event.stopPropagation).toHaveBeenCalled();

    confirmSpy.and.returnValue(true);
    app.deleteMealFromSidebar(event, 7);
    httpMock.expectOne('/api/meals/7').flush(null);
    httpMock.expectOne('/api/dashboard?days=1').flush(null);
    expect(navSpy).toHaveBeenCalledWith('/chat');
  });
});
