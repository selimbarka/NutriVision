import { TestBed } from '@angular/core/testing';

import { AiPromptInputComponent } from './ai-prompt-input.component';

describe('AiPromptInputComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AiPromptInputComponent],
    }).compileComponents();
  });

  it('starts collapsed and expands on click, then collapses on Escape when empty', () => {
    const fixture = TestBed.createComponent(AiPromptInputComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.expanded()).toBeFalse();
    expect(comp.showMic()).toBeTrue();
    expect(comp.showArrow()).toBeFalse();

    comp.expand();
    fixture.detectChanges();
    expect(comp.expanded()).toBeTrue();

    const esc = new KeyboardEvent('keydown', { key: 'Escape' });
    comp.onKeyDown(esc);
    expect(comp.expanded()).toBeFalse();
  });

  it('morphs action button to send arrow on input and submits on Enter', () => {
    const fixture = TestBed.createComponent(AiPromptInputComponent);
    const comp = fixture.componentInstance;
    const submitSpy = jasmine.createSpy('submit');
    comp.submitPrompt.subscribe(submitSpy);
    fixture.detectChanges();

    comp.onInputChange('Un plat riche en protéines');
    fixture.detectChanges();

    expect(comp.expanded()).toBeTrue();
    expect(comp.showArrow()).toBeTrue();
    expect(comp.showMic()).toBeFalse();

    const enter = new KeyboardEvent('keydown', { key: 'Enter' });
    spyOn(enter, 'preventDefault');
    comp.onKeyDown(enter);

    expect(enter.preventDefault).toHaveBeenCalled();
    expect(submitSpy).toHaveBeenCalledTimes(1);
    expect(comp.expanded()).toBeFalse();
  });

  it('switches mode between Scanner Vision and Coach MCP and cycles effort levels', () => {
    const fixture = TestBed.createComponent(AiPromptInputComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.selectedMode().id).toBe('vision');
    comp.toggleModeMenu(new MouseEvent('click'));
    expect(comp.modeMenuOpen()).toBeTrue();

    comp.selectMode(comp.modes[1], new MouseEvent('click'));
    expect(comp.coachMode()).toBeTrue();
    expect(comp.selectedMode().id).toBe('coach');
    expect(comp.modeMenuOpen()).toBeFalse();

    expect(comp.effort()).toBe('Équilibré');
    comp.cycleEffort(new MouseEvent('click'));
    expect(comp.effort()).toBe('Détaillé');
    expect(comp.isHigh()).toBeTrue();
    comp.cycleEffort(new MouseEvent('click'));
    expect(comp.effort()).toBe('Rapide');
    expect(comp.isMediumOrHigh()).toBeFalse();
  });

  it('auto-expands on attachment, emits remove/pick events, and opens/closes FLIP preview modal', () => {
    const fixture = TestBed.createComponent(AiPromptInputComponent);
    const comp = fixture.componentInstance;
    const pickFileSpy = jasmine.createSpy('pickFile');
    const pickCamSpy = jasmine.createSpy('pickCamera');
    const removeSpy = jasmine.createSpy('remove');
    comp.pickFile.subscribe(pickFileSpy);
    comp.pickCamera.subscribe(pickCamSpy);
    comp.removeAttachment.subscribe(removeSpy);

    fixture.componentRef.setInput('attachmentUrl', 'blob:http://localhost/burger.jpg');
    fixture.componentRef.setInput('attachmentName', 'burger.jpg');
    fixture.detectChanges();

    expect(comp.hasAttachment()).toBeTrue();
    expect(comp.expanded()).toBeTrue();
    expect(comp.showArrow()).toBeTrue();

    comp.onPlusClick(new MouseEvent('click'));
    comp.onCameraClick(new MouseEvent('click'));
    expect(pickFileSpy).toHaveBeenCalled();
    expect(pickCamSpy).toHaveBeenCalled();

    comp.openAttachmentModal(new MouseEvent('click'));
    expect(comp.modalPhase()).not.toBe('closed');
    expect(comp.modalGeometry()).toBeTruthy();

    comp.onDocumentEscape();
    expect(comp.modalPhase()).toBe('closing');
    comp.onModalTransitionEnd();
    expect(comp.modalPhase()).toBe('closed');

    comp.onRemoveThumb(new MouseEvent('click'));
    expect(removeSpy).toHaveBeenCalled();
  });

  it('emits voiceError when SpeechRecognition is unavailable and collapses on outside blur', async () => {
    const fixture = TestBed.createComponent(AiPromptInputComponent);
    const comp = fixture.componentInstance;
    const voiceErrSpy = jasmine.createSpy('voiceError');
    comp.voiceError.subscribe(voiceErrSpy);
    fixture.detectChanges();

    const win = window as unknown as Record<string, unknown>;
    const origSR = win['SpeechRecognition'];
    const origWebkit = win['webkitSpeechRecognition'];
    win['SpeechRecognition'] = undefined;
    win['webkitSpeechRecognition'] = undefined;
    try {
      await comp.startRecording();
      expect(voiceErrSpy).toHaveBeenCalled();
    } finally {
      win['SpeechRecognition'] = origSR;
      win['webkitSpeechRecognition'] = origWebkit;
    }

    comp.expand();
    comp.onContainerFocusOut(new FocusEvent('focusout', { relatedTarget: null }));
    expect(comp.expanded()).toBeFalse();
  });
});
