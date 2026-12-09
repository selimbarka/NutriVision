import { TestBed } from '@angular/core/testing';

import { ItadakiOrbComponent } from './itadaki-orb.component';
import { MacroRingComponent } from './macro-ring.component';

describe('Itadaki visual widgets', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItadakiOrbComponent, MacroRingComponent],
    }).compileComponents();
  });

  it('renders ItadakiOrbComponent in idle and thinking modes', () => {
    const fixture = TestBed.createComponent(ItadakiOrbComponent);
    fixture.detectChanges();
    const wrap = fixture.nativeElement.querySelector('.orb-wrap') as HTMLElement;
    expect(wrap.classList.contains('thinking')).toBeFalse();
    expect(wrap.classList.contains('sm')).toBeFalse();

    fixture.componentRef.setInput('size', 'sm');
    fixture.componentRef.setInput('thinking', true);
    fixture.detectChanges();
    expect(wrap.classList.contains('thinking')).toBeTrue();
    expect(wrap.classList.contains('sm')).toBeTrue();
  });

  it('renders MacroRingComponent with clamped progress and all 4 tones', () => {
    const fixture = TestBed.createComponent(MacroRingComponent);
    const comp = fixture.componentInstance;

    fixture.componentRef.setInput('percent', 150);
    fixture.componentRef.setInput('tone', 'kcal');
    fixture.componentRef.setInput('valueText', '100%');
    fixture.componentRef.setInput('subText', 'objectif');
    fixture.componentRef.setInput('label', 'Calories');
    fixture.detectChanges();

    expect(comp.clampedPercent()).toBe(100);
    expect(comp.dashOffset()).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('100%');
    expect(fixture.nativeElement.textContent).toContain('Calories');

    fixture.componentRef.setInput('percent', -20);
    fixture.componentRef.setInput('tone', 'protein');
    expect(comp.clampedPercent()).toBe(0);
    expect(comp.colors().start).toBe('#fb7185');

    fixture.componentRef.setInput('tone', 'carbs');
    expect(comp.colors().start).toBe('#fbbf24');

    fixture.componentRef.setInput('tone', 'fat');
    expect(comp.colors().start).toBe('#38bdf8');
  });
});
