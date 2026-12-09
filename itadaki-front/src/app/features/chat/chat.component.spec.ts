import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ChatComponent } from './chat.component';

describe('ChatComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should render ChatGPT/DeepSeek welcome state when no meal is selected', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain("Qu'avez-vous mangé aujourd'hui");
    expect(el.querySelectorAll('.starter-chip').length).toBe(4);
  });

  it('should toggle Coach Recette mode pill', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
    expect(comp.coachMode()).toBeFalse();
    comp.toggleCoachMode();
    expect(comp.coachMode()).toBeTrue();
  });

  it('should keep attached photo after change detection (no effect reset loop)', () => {
    const fixture = TestBed.createComponent(ChatComponent);
    const comp = fixture.componentInstance;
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
  });
});
