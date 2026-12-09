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

  it('calls GET /api/dashboard?days=7', () => {
    service.getDashboard(7).subscribe();
    const req = httpMock.expectOne('/api/dashboard?days=7');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('calls POST /api/meals/:id/reanalyze with feedback', () => {
    service.reanalyzeMeal(42, 'C est un risotto').subscribe();
    const req = httpMock.expectOne('/api/meals/42/reanalyze');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ feedback: 'C est un risotto' });
    req.flush({});
  });

  it('calls POST /api/coach/suggest with preferences', () => {
    service.suggestRecipe('végétarien').subscribe();
    const req = httpMock.expectOne('/api/coach/suggest');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ preferences: 'végétarien' });
    req.flush({});
  });
});
