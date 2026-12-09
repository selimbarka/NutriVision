import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ItadakiApiService } from './itadaki-api.service';

describe('ItadakiApiService', () => {
  let service: ItadakiApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ItadakiApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls POST /api/meals with image and optional hint', () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'burger.jpg', { type: 'image/jpeg' });
    service.analyzeMeal(file, '  2 burgers maison  ').subscribe();

    const req = httpMock.expectOne('/api/meals');
    expect(req.request.method).toBe('POST');
    const body = req.request.body as FormData;
    expect(body.get('image')).toBeTruthy();
    expect(body.get('hint')).toBe('2 burgers maison');
    req.flush({});

    service.analyzeMeal(file, '   ').subscribe();
    const reqNoHint = httpMock.expectOne('/api/meals');
    expect((reqNoHint.request.body as FormData).has('hint')).toBeFalse();
    reqNoHint.flush({});
  });

  it('calls GET /api/meals, GET /api/meals/:id, and DELETE /api/meals/:id', () => {
    service.listMeals().subscribe();
    expect(httpMock.expectOne('/api/meals').request.method).toBe('GET');

    service.getMeal(12).subscribe();
    expect(httpMock.expectOne('/api/meals/12').request.method).toBe('GET');

    service.deleteMeal(12).subscribe();
    expect(httpMock.expectOne('/api/meals/12').request.method).toBe('DELETE');
  });

  it('calls POST /api/meals/:id/reanalyze and /manual-correction', () => {
    service.reanalyzeMeal(42, 'C est un risotto').subscribe();
    const req = httpMock.expectOne('/api/meals/42/reanalyze');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ feedback: 'C est un risotto' });
    req.flush({});

    service
      .correctManually(42, { dishName: 'Risotto', carbsG: 50, fatG: 10, proteinG: 12, note: 'pesé' })
      .subscribe();
    const manualReq = httpMock.expectOne('/api/meals/42/manual-correction');
    expect(manualReq.request.method).toBe('POST');
    expect(manualReq.request.body.dishName).toBe('Risotto');
    manualReq.flush({});
  });

  it('calls GET/PUT /api/profile and GET /api/dashboard', () => {
    service.getProfile().subscribe();
    expect(httpMock.expectOne('/api/profile').request.method).toBe('GET');

    const payload = {
      name: 'Alice',
      weightKg: 62,
      heightCm: 168,
      age: 26,
      sex: 'FEMALE' as const,
      activityLevel: 'ACTIVE' as const,
      goal: 'MAINTAIN' as const,
    };
    service.updateProfile(payload).subscribe();
    const putReq = httpMock.expectOne('/api/profile');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual(payload);
    putReq.flush({});

    service.getDashboard().subscribe();
    expect(httpMock.expectOne('/api/dashboard?days=7').request.method).toBe('GET');

    service.getDashboard(1).subscribe();
    expect(httpMock.expectOne('/api/dashboard?days=1').request.method).toBe('GET');
  });

  it('calls POST /api/coach/suggest with or without preferences', () => {
    service.suggestRecipe('  végétarien  ').subscribe();
    const req = httpMock.expectOne('/api/coach/suggest');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ preferences: 'végétarien' });
    req.flush({});

    service.suggestRecipe().subscribe();
    const emptyReq = httpMock.expectOne('/api/coach/suggest');
    expect(emptyReq.request.body).toEqual({});
    emptyReq.flush({});
  });
});
