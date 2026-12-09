import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { MealAnalysis, MealDetail, RecipeSuggestion } from '../../core/models/itadaki.models';
import { ChatComponent } from './chat.component';

const SAMPLE_ANALYSIS_V1: MealAnalysis = {
  id: 101,
  version: 1,
  source: 'AI_INITIAL',
  dishName: 'Poke Bowl Saumon',
  ingredients: [
    { name: 'Riz', quantityGrams: 150, carbsG: 42, fatG: 1, proteinG: 4, calories: 193 },
    { name: 'Saumon', quantityGrams: 120, carbsG: 0, fatG: 14, proteinG: 25, calories: 226 },
  ],
  carbsG: 42,
  fatG: 15,
  proteinG: 29,
  calories: 419,
  healthTip: 'Riche en oméga-3.',
  userFeedback: null,
  analyzedAt: '2026-12-09T12:00:00',
};

const SAMPLE_ANALYSIS_V2: MealAnalysis = {
  ...SAMPLE_ANALYSIS_V1,
  id: 102,
  version: 2,
  source: 'AI_REFINED',
  dishName: 'Poke Bowl Thon',
  userFeedback: 'C est du thon pas du saumon',
  analyzedAt: '2026-12-09T12:05:00',
};

const SAMPLE_ANALYSIS_V3: MealAnalysis = {
  ...SAMPLE_ANALYSIS_V1,
  id: 103,
  version: 3,
  source: 'USER_MANUAL',
  dishName: 'Poke Bowl Thon Pesé',
  carbsG: 50,
  fatG: 10,
  proteinG: 30,
  calories: 410,
  userFeedback: 'Pesé sur balance',
  analyzedAt: '2026-12-09T12:10:00',
};

const SAMPLE_MEAL: MealDetail = {
  id: 55,
  imageUrl: '/api/meals/55/image',
  eatenAt: '2026-12-09T12:00:00',
  currentAnalysis: SAMPLE_ANALYSIS_V3,
  analyses: [SAMPLE_ANALYSIS_V3, SAMPLE_ANALYSIS_V2, SAMPLE_ANALYSIS_V1],
};

const SAMPLE_RECIPE: RecipeSuggestion = {
  title: 'Salade pois chiches & feta',
  description: 'Rapide et équilibrée',
  ingredients: ['150 g pois chiches', '40 g feta'],
  steps: ['Mélanger et assaisonner.'],
  carbsG: 30,
  fatG: 10,
  proteinG: 15,
  calories: 270,
  nutritionRationale: 'Adapté à vos macros restantes.',
  source: 'Open Food Facts',
};

describe('ChatComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders welcome state and toggles Coach mode & placeholders', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain("Qu'avez-vous mangé aujourd'hui");
    expect(el.querySelectorAll('.starter-chip').length).toBe(4);
    expect(comp.composerPlaceholder).toContain('Joignez la photo');

    comp.toggleCoachMode();
    expect(comp.coachMode()).toBeTrue();
    expect(comp.composerPlaceholder).toContain('Coach MCP');
  });

  it('keeps attached photo after change detection and uploads with hint', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    const navSpy = spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();

    const file = new File([new Uint8Array([137, 80, 78, 71])], 'plat.png', { type: 'image/png' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(comp.pendingFile()).toBe(file);
    expect(comp.pendingPreviewUrl()).toBeTruthy();
    expect(comp.canSend).toBeTrue();
    expect(comp.composerPlaceholder).toContain('Optionnel');

    comp.draftText = '2 burgers maison';
    comp.send();

    const req = httpMock.expectOne('/api/meals');
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('hint')).toBe('2 burgers maison');
    req.flush(SAMPLE_MEAL);

    httpMock.expectOne('/api/meals').flush([]);
    httpMock.expectOne('/api/dashboard?days=1').flush(null);

    expect(comp.activeMeal()?.id).toBe(55);
    expect(comp.thinkingText()).toBeNull();
    expect(navSpy).toHaveBeenCalledWith(['/chat', 55], { replaceUrl: true });
  });

  it('handles photo upload failure, oversized file rejection, drag/drop and paste', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    // Oversized file (> 5MB)
    const huge = new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'huge.jpg', { type: 'image/jpeg' });
    const dropEv = {
      preventDefault: jasmine.createSpy('preventDefault'),
      dataTransfer: { files: [huge] },
    } as unknown as DragEvent;
    comp.onDragOver(dropEv);
    expect(comp.isDragging()).toBeTrue();
    comp.onDrop(dropEv);
    expect(comp.isDragging()).toBeFalse();
    expect(comp.pendingFile()).toBeNull();
    expect(comp.messages().at(-1)?.role).toBe('assistant');

    // Paste valid image
    const pastedFile = new File([new Uint8Array([1, 2, 3])], 'paste.png', { type: 'image/png' });
    const pasteEv = {
      preventDefault: jasmine.createSpy('preventDefault'),
      clipboardData: {
        items: [{ type: 'image/png', getAsFile: () => pastedFile }],
      },
    } as unknown as ClipboardEvent;
    comp.onPaste(pasteEv);
    expect(pasteEv.preventDefault).toHaveBeenCalled();
    expect(comp.pendingFile()).toBe(pastedFile);

    // Send & fail with 502
    comp.send();
    httpMock.expectOne('/api/meals').flush({ detail: 'Groq indisponible' }, { status: 502, statusText: 'Bad Gateway' });
    expect(comp.thinkingText()).toBeNull();
    const last = comp.messages().at(-1);
    expect(last?.role === 'assistant' && last.kind === 'error' ? last.text : '').toBe('Groq indisponible');
  });

  it('loads multi-version meal history by route id, refines with AI, and submits manual correction', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('id', '55');
    fixture.detectChanges();

    httpMock.expectOne('/api/meals/55').flush(SAMPLE_MEAL);
    expect(comp.activeMeal()?.id).toBe(55);
    expect(comp.messages().length).toBe(6); // 3 user + 3 assistant messages in v1->v2->v3 order
    expect(comp.composerPlaceholder).toContain('Corrigez cette analyse');

    // AI refinement via Enter key
    comp.draftText = 'En fait 200 g de riz';
    const enterEv = { key: 'Enter', shiftKey: false, preventDefault: jasmine.createSpy('preventDefault') } as unknown as KeyboardEvent;
    comp.onKeyDown(enterEv);
    expect(enterEv.preventDefault).toHaveBeenCalled();

    const refineReq = httpMock.expectOne('/api/meals/55/reanalyze');
    expect(refineReq.request.body).toEqual({ feedback: 'En fait 200 g de riz' });
    refineReq.flush({ ...SAMPLE_ANALYSIS_V2, id: 104, version: 4 });
    httpMock.expectOne('/api/meals').flush([]);
    httpMock.expectOne('/api/dashboard?days=1').flush(null);
    expect(comp.activeMeal()?.currentAnalysis?.version).toBe(4);

    // Inline manual editor + previewAtwater + submit
    comp.openManualEditor(SAMPLE_ANALYSIS_V1);
    expect(comp.manualEditOpen()).toBeTrue();
    comp.manualCarbs = 50;
    comp.manualFat = 10;
    comp.manualProtein = 20;
    expect(comp.previewAtwater).toBe(370); // 50*4 + 20*4 + 10*9

    comp.submitManualCorrection();
    const manualReq = httpMock.expectOne('/api/meals/55/manual-correction');
    expect(manualReq.request.body.carbsG).toBe(50);
    manualReq.flush({ ...SAMPLE_ANALYSIS_V3, id: 105, version: 5 });
    httpMock.expectOne('/api/meals').flush([]);
    httpMock.expectOne('/api/dashboard?days=1').flush(null);
    expect(comp.activeMeal()?.currentAnalysis?.version).toBe(5);
  });

  it('sends quick coach requests, handles errors, and computes macroShare', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.askQuickCoach('Rapide 15 min');
    const coachReq = httpMock.expectOne('/api/coach/suggest');
    expect(coachReq.request.body).toEqual({ preferences: 'Rapide 15 min' });
    coachReq.flush(SAMPLE_RECIPE);

    const last = comp.messages().at(-1);
    expect(last?.role === 'assistant' && last.kind === 'recipe' ? last.recipe.title : '').toBe(
      'Salade pois chiches & feta',
    );

    // Coach error path
    comp.askQuickCoach('Sans gluten');
    httpMock.expectOne('/api/coach/suggest').flush({ detail: 'Quota dépassé' }, { status: 502, statusText: 'Bad Gateway' });
    const errMsg = comp.messages().at(-1);
    expect(errMsg?.role === 'assistant' && errMsg.kind === 'error' ? errMsg.text : '').toBe('Quota dépassé');

    // macroShare calculations including zero-calorie fallback
    expect(comp.macroShare(SAMPLE_ANALYSIS_V1, 'carbs')).toBeGreaterThan(0);
    expect(comp.macroShare(SAMPLE_ANALYSIS_V1, 'fat')).toBeGreaterThan(0);
    expect(comp.macroShare(SAMPLE_ANALYSIS_V1, 'protein')).toBeGreaterThan(0);
    const zeroAnalysis = { ...SAMPLE_ANALYSIS_V1, carbsG: 0, fatG: 0, proteinG: 0 };
    expect(comp.macroShare(zeroAnalysis, 'carbs')).toBe(33);
  });

  it('shows error card when loading an unknown meal id fails', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('id', '9999');
    fixture.detectChanges();

    httpMock.expectOne('/api/meals/9999').flush({ detail: 'Repas introuvable' }, { status: 404, statusText: 'Not Found' });
    expect(comp.loadingHistory()).toBeFalse();
    expect(comp.activeMeal()).toBeNull();
    const msg = comp.messages()[0];
    expect(msg?.role === 'assistant' && msg.kind === 'error' ? msg.text : '').toBe('Repas introuvable');
  });
});
