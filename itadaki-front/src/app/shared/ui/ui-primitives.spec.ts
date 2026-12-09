import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ITADAKI_ICONS } from './icons';
import { UiAnimatedNumberComponent } from './ui-animated-number.component';
import { UiButtonComponent } from './ui-button.component';
import { UiSegmentedTabsComponent } from './ui-segmented-tabs.component';
import { UiSpotlightCardComponent } from './ui-spotlight-card.component';

@Component({
  standalone: true,
  imports: [UiButtonComponent],
  template: `
    <app-ui-button variant="primary" routerLink="/chat">Nouveau scan</app-ui-button>
    <app-ui-button variant="secondary">Ajuster TDEE</app-ui-button>
  `,
})
class ButtonProjectionHostComponent {}

describe('Itadaki Design System UI primitives', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        UiButtonComponent,
        UiSegmentedTabsComponent,
        UiSpotlightCardComponent,
        UiAnimatedNumberComponent,
      ],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders UiButtonComponent as button or routerLink and emits pressed', () => {
    const fixture = TestBed.createComponent(UiButtonComponent);
    const comp = fixture.componentInstance;
    const pressedSpy = jasmine.createSpy('pressed');
    comp.pressed.subscribe(pressedSpy);

    fixture.componentRef.setInput('variant', 'primary');
    fixture.componentRef.setInput('size', 'lg');
    fixture.componentRef.setInput('icon', ITADAKI_ICONS.Camera);
    fixture.detectChanges();

    expect(comp.iconSize()).toBe(18);
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    btn.click();
    expect(pressedSpy).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('routerLink', '/dashboard');
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();
    expect(comp.iconSize()).toBe(14);
    expect(fixture.nativeElement.querySelector('a')).toBeTruthy();

    const host = TestBed.createComponent(ButtonProjectionHostComponent);
    host.detectChanges();
    expect(host.nativeElement.querySelector('a')?.textContent?.trim()).toBe('Nouveau scan');
    expect(host.nativeElement.querySelector('button')?.textContent?.trim()).toBe('Ajuster TDEE');
  });

  it('switches active tab in UiSegmentedTabsComponent and updates indicator', () => {
    const fixture = TestBed.createComponent(UiSegmentedTabsComponent);
    const comp = fixture.componentInstance;

    fixture.componentRef.setInput('tabs', [
      { id: 'a', label: 'Tab A', icon: ITADAKI_ICONS.BarChart3 },
      { id: 'b', label: 'Tab B', badge: 5 },
    ]);
    fixture.componentRef.setInput('active', 'a');
    fixture.detectChanges();

    comp.select('b');
    fixture.detectChanges();
    expect(comp.active()).toBe('b');
    expect(fixture.nativeElement.textContent).toContain('Tab B');
    expect(fixture.nativeElement.textContent).toContain('5');
  });

  it('tracks pointer spotlight coordinates on UiSpotlightCardComponent', () => {
    const fixture = TestBed.createComponent(UiSpotlightCardComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('tone', 'hero');
    fixture.componentRef.setInput('interactive', true);
    fixture.detectChanges();

    comp.onPointerMove(new PointerEvent('pointermove', { clientX: 120, clientY: 80 }));
    const surface = comp.surface()?.nativeElement;
    expect(surface?.style.getPropertyValue('--mx')).toBeTruthy();
    expect(surface?.style.getPropertyValue('--my')).toBeTruthy();
  });

  it('formats values cleanly in UiAnimatedNumberComponent', () => {
    const fixture = TestBed.createComponent(UiAnimatedNumberComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('value', 0);
    fixture.detectChanges();
    expect(comp.formatted()).toBe('0');

    fixture.componentRef.setInput('value', 1840);
    fixture.detectChanges();
    expect(comp.displayed()).toBeGreaterThanOrEqual(0);
  });
});
