import { TestBed } from '@angular/core/testing';

import { SourceBadgeComponent } from './source-badge.component';

describe('SourceBadgeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SourceBadgeComponent],
    }).compileComponents();
  });

  it('renders label and cssClass for each AnalysisSource', () => {
    const fixture = TestBed.createComponent(SourceBadgeComponent);

    fixture.componentRef.setInput('source', 'AI_INITIAL');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('IA initiale');
    expect(fixture.nativeElement.querySelector('span[tuiBadge]')?.classList).toContain('initial');

    fixture.componentRef.setInput('source', 'AI_REFINED');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('IA affinée');
    expect(fixture.nativeElement.querySelector('span[tuiBadge]')?.classList).toContain('refined');

    fixture.componentRef.setInput('source', 'USER_MANUAL');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('Manuelle');
    expect(fixture.nativeElement.querySelector('span[tuiBadge]')?.classList).toContain('manual');
  });
});
