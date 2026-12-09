import { TestBed } from '@angular/core/testing';

import { ItadakiOrbComponent } from './itadaki-orb.component';

describe('Itadaki visual widgets', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItadakiOrbComponent],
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
});
