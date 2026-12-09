import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export interface PromptModeOption {
  id: 'vision' | 'coach';
  label: string;
  subtitle: string;
}

export type PromptEffort = 'Rapide' | 'Équilibré' | 'Détaillé';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  webkitAudioContext?: typeof AudioContext;
}

interface FlipRect {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: number;
}

const MODES: PromptModeOption[] = [
  { id: 'vision', label: 'Scanner Vision', subtitle: 'Qwen 3.8 · Analyse & affinage' },
  { id: 'coach', label: 'Coach MCP', subtitle: 'Open Food Facts · Recettes' },
];

const EFFORTS: PromptEffort[] = ['Rapide', 'Équilibré', 'Détaillé'];

@Component({
  selector: 'app-ai-prompt-input',
  standalone: true,
  templateUrl: './ai-prompt-input.component.html',
  styleUrl: './ai-prompt-input.component.scss',
})
export class AiPromptInputComponent {
  readonly value = model<string>('');
  readonly coachMode = model<boolean>(false);
  readonly effort = model<PromptEffort>('Équilibré');

  readonly placeholder = input<string>('Posez une question ou joignez un plat…');
  readonly disabled = input<boolean>(false);
  readonly attachmentUrl = input<string | null>(null);
  readonly attachmentName = input<string>('');

  readonly submitPrompt = output<void>();
  readonly pickFile = output<void>();
  readonly pickCamera = output<void>();
  readonly removeAttachment = output<void>();
  readonly voiceError = output<string>();

  readonly containerRef = viewChild<ElementRef<HTMLDivElement>>('container');
  readonly textareaRef = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');
  readonly thumbBtnRef = viewChild<ElementRef<HTMLButtonElement>>('thumbBtn');
  readonly topFadeRef = viewChild<ElementRef<HTMLDivElement>>('topFade');
  readonly bottomFadeRef = viewChild<ElementRef<HTMLDivElement>>('bottomFade');

  readonly modes = MODES;
  readonly efforts = EFFORTS;

  readonly expanded = signal(false);
  readonly smoothResize = signal(false);
  readonly modeMenuOpen = signal(false);
  readonly hoverIndex = signal<number | null>(null);
  readonly textareaHeight = signal(68);
  readonly isScrolling = signal(false);
  readonly isRecording = signal(false);
  readonly audioBars = signal<number[]>([0, 0, 0, 0, 0]);

  // FLIP shared-element attachment modal state
  readonly modalPhase = signal<'closed' | 'opening' | 'open' | 'closing'>('closed');
  readonly modalOrigin = signal<FlipRect | null>(null);
  readonly modalTarget = signal<FlipRect | null>(null);
  private naturalWidth = 800;
  private naturalHeight = 600;

  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private rafId: number | null = null;
  private recognition: SpeechRecognitionLike | null = null;

  readonly hasAttachment = computed(() => Boolean(this.attachmentUrl()));
  readonly hasValue = computed(() => this.value().trim().length > 0 || this.hasAttachment());
  readonly containerHeight = computed(() => Math.max(116, this.textareaHeight() + 48));

  readonly selectedMode = computed<PromptModeOption>(() =>
    this.coachMode() ? MODES[1] : MODES[0],
  );

  readonly showArrow = computed(() => this.hasValue() && !this.isRecording());
  readonly showStop = computed(() => this.isRecording());
  readonly showMic = computed(() => !this.hasValue() && !this.isRecording());

  readonly isMediumOrHigh = computed(() => this.effort() !== 'Rapide');
  readonly isHigh = computed(() => this.effort() === 'Détaillé');

  readonly modalGeometry = computed<FlipRect | null>(() => {
    const phase = this.modalPhase();
    if (phase === 'closed') return null;
    if (phase === 'open' && this.modalTarget()) return this.modalTarget();
    return this.modalOrigin();
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopRecording());

    // Auto-expand when text or attachment arrives externally (e.g. Ctrl+V, drag & drop)
    effect(() => {
      const text = this.value();
      const attached = this.hasAttachment();
      untracked(() => {
        if ((text.trim().length > 0 || attached) && !this.expanded()) {
          this.smoothResize.set(false);
          this.expanded.set(true);
        }
        queueMicrotask(() => this.syncTextareaHeight());
      });
    });

    // Focus textarea smoothly right after expanding
    effect(() => {
      const isExp = this.expanded();
      const recording = this.isRecording();
      if (isExp && !recording) {
        setTimeout(() => {
          const el = this.textareaRef()?.nativeElement;
          if (el && document.activeElement !== el) {
            el.focus();
            const len = el.value.length;
            el.setSelectionRange(len, len);
          }
        }, 50);
      }
    });
  }

  @HostListener('document:mousedown', ['$event'])
  onDocumentMouseDown(event: MouseEvent): void {
    if (!this.modeMenuOpen()) return;
    const host = this.containerRef()?.nativeElement;
    if (host && !host.contains(event.target as Node)) {
      this.modeMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onDocumentEscape(): void {
    if (this.modalPhase() === 'open' || this.modalPhase() === 'opening') {
      this.closeAttachmentModal();
    }
  }

  expand(): void {
    if (this.disabled()) return;
    this.smoothResize.set(false);
    this.expanded.set(true);
  }

  onCardMouseDown(event: MouseEvent): void {
    const textarea = this.textareaRef()?.nativeElement;
    if (this.expanded() && event.target !== textarea && !this.isRecording()) {
      event.preventDefault();
      textarea?.focus();
    }
  }

  onContainerFocusOut(event: FocusEvent): void {
    const host = this.containerRef()?.nativeElement;
    if (host && event.relatedTarget && host.contains(event.relatedTarget as Node)) {
      return;
    }
    if (!this.hasValue() && !this.isRecording()) {
      this.smoothResize.set(false);
      this.expanded.set(false);
      this.modeMenuOpen.set(false);
    }
  }

  onInputChange(val: string): void {
    this.smoothResize.set(true);
    this.value.set(val);
    this.syncTextareaHeight();
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.triggerSubmit();
      return;
    }
    if (event.key === 'Escape' && !this.hasValue() && !this.isRecording()) {
      this.smoothResize.set(false);
      this.expanded.set(false);
      this.modeMenuOpen.set(false);
    }
  }

  onScroll(): void {
    this.updateFades();
  }

  toggleModeMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.modeMenuOpen.update((v) => !v);
  }

  selectMode(mode: PromptModeOption, event: MouseEvent): void {
    event.stopPropagation();
    this.coachMode.set(mode.id === 'coach');
    this.modeMenuOpen.set(false);
  }

  cycleEffort(event: MouseEvent): void {
    event.stopPropagation();
    const idx = EFFORTS.indexOf(this.effort());
    this.effort.set(EFFORTS[(idx + 1) % EFFORTS.length]);
  }

  onPlusClick(event: MouseEvent): void {
    event.stopPropagation();
    this.pickFile.emit();
  }

  onCameraClick(event: MouseEvent): void {
    event.stopPropagation();
    this.pickCamera.emit();
  }

  onRemoveThumb(event: MouseEvent): void {
    event.stopPropagation();
    this.smoothResize.set(true);
    this.removeAttachment.emit();
  }

  onThumbImageLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    this.naturalWidth = img.naturalWidth || 800;
    this.naturalHeight = img.naturalHeight || 600;
  }

  openAttachmentModal(event: MouseEvent): void {
    event.stopPropagation();
    const btn = this.thumbBtnRef()?.nativeElement;
    if (!btn || !this.attachmentUrl()) return;

    const rect = btn.getBoundingClientRect();
    const maxW = Math.min(window.innerWidth * 0.86, 560);
    const maxH = Math.min(window.innerHeight * 0.78, 720);
    const scale = Math.min(maxW / this.naturalWidth, maxH / this.naturalHeight, 1.6);
    const width = this.naturalWidth * scale;
    const height = this.naturalHeight * scale;

    this.modalOrigin.set({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      radius: 12,
    });
    this.modalTarget.set({
      top: (window.innerHeight - height) / 2,
      left: (window.innerWidth - width) / 2,
      width,
      height,
      radius: 20,
    });
    this.modalPhase.set('opening');
    requestAnimationFrame(() => this.modalPhase.set('open'));
  }

  closeAttachmentModal(): void {
    if (this.modalPhase() === 'closed') return;
    this.modalPhase.set('closing');
  }

  onModalTransitionEnd(): void {
    if (this.modalPhase() === 'closing') {
      this.modalPhase.set('closed');
    }
  }

  onActionButtonClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled()) return;

    if (this.isRecording()) {
      this.stopRecording();
    } else if (this.hasValue()) {
      this.triggerSubmit();
    } else {
      void this.startRecording();
    }
  }

  triggerSubmit(): void {
    if (this.disabled() || !this.hasValue()) return;
    this.smoothResize.set(false);
    this.modeMenuOpen.set(false);
    this.submitPrompt.emit();
    this.expanded.set(false);
  }

  async startRecording(): Promise<void> {
    const win = window as unknown as SpeechWindow;
    const SpeechRecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      this.voiceError.emit('La dictée vocale n’est pas prise en charge par ce navigateur.');
      return;
    }

    this.smoothResize.set(false);
    this.expanded.set(true);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || win.webkitAudioContext;
        if (AudioCtx) {
          this.audioContext = new AudioCtx();
          const analyser = this.audioContext.createAnalyser();
          analyser.fftSize = 64;
          const source = this.audioContext.createMediaStreamSource(this.stream);
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            analyser.getByteFrequencyData(dataArray);
            const bands = [0, 0, 0, 0, 0];
            const step = Math.max(1, Math.floor(dataArray.length / 5));
            for (let i = 0; i < 5; i++) {
              let sum = 0;
              for (let j = 0; j < step; j++) {
                sum += dataArray[i * step + j] ?? 0;
              }
              bands[i] = sum / step / 255;
            }
            this.audioBars.set(bands);
            this.rafId = requestAnimationFrame(tick);
          };
          tick();
        }
      }
    } catch {
      this.voiceError.emit('Accès au microphone refusé ou indisponible.');
      return;
    }

    const recognition = new SpeechRecCtor();
    recognition.lang = 'fr-FR';
    recognition.continuous = true;
    recognition.interimResults = true;

    let baseline = this.value().trim();

    recognition.onresult = (event) => {
      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalChunk += res[0].transcript;
        } else {
          interim += res[0].transcript;
        }
      }
      if (finalChunk) {
        baseline = (baseline ? baseline + ' ' : '') + finalChunk.trim();
      }
      const next = (baseline + (interim ? ' ' + interim.trim() : '')).trim();
      this.onInputChange(next);
      const el = this.textareaRef()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    };

    recognition.onerror = () => this.stopRecording();
    recognition.onend = () => this.stopRecording();

    this.recognition = recognition;
    this.isRecording.set(true);
    recognition.start();
  }

  stopRecording(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore already-stopped recognition
      }
      this.recognition = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
    }
    this.isRecording.set(false);
    this.audioBars.set([0, 0, 0, 0, 0]);
  }

  private syncTextareaHeight(): void {
    const el = this.textareaRef()?.nativeElement;
    if (!el) return;

    const prev = el.style.height;
    el.style.transition = 'none';
    el.style.height = '0px';
    const scrollH = el.scrollHeight;
    el.style.height = prev;
    void el.offsetHeight;
    el.style.transition = '';

    const nextH = Math.max(68, Math.min(scrollH, 160));
    el.style.height = `${nextH}px`;
    this.textareaHeight.set(nextH);
    this.isScrolling.set(scrollH > 160);
    queueMicrotask(() => this.updateFades());
  }

  private updateFades(): void {
    const el = this.textareaRef()?.nativeElement;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const topEl = this.topFadeRef()?.nativeElement;
    const botEl = this.bottomFadeRef()?.nativeElement;
    if (topEl) {
      topEl.style.opacity = String(Math.min(scrollTop / 20, 1));
    }
    if (botEl) {
      const bottomScroll = scrollHeight - clientHeight - scrollTop;
      botEl.style.opacity = String(Math.min(Math.max(bottomScroll - 16, 0) / 10, 1));
    }
  }
}
