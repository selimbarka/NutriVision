import { Component, computed, input } from '@angular/core';

export type RingTone = 'kcal' | 'protein' | 'carbs' | 'fat';

let ringCounter = 0;

/**
 * Anneau de progression circulaire lumineux SVG (calories / protéines / glucides / lipides).
 */
@Component({
  selector: 'app-macro-ring',
  standalone: true,
  template: `
    <div class="ring-box" [style.width.px]="size()" [style.height.px]="size()">
      <svg
        [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
        [attr.width]="size()"
        [attr.height]="size()"
        class="ring-svg"
        [class]="'tone-' + tone()"
      >
        <defs>
          <linearGradient [attr.id]="gradId" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" [attr.stop-color]="colors().start" />
            <stop offset="100%" [attr.stop-color]="colors().end" />
          </linearGradient>
        </defs>

        <circle
          class="ring-track"
          [attr.cx]="center()"
          [attr.cy]="center()"
          [attr.r]="radius()"
          [attr.stroke-width]="strokeWidth()"
        />

        <circle
          class="ring-progress"
          [attr.cx]="center()"
          [attr.cy]="center()"
          [attr.r]="radius()"
          [attr.stroke-width]="strokeWidth()"
          [attr.stroke]="'url(#' + gradId + ')'"
          [attr.stroke-dasharray]="circumference()"
          [attr.stroke-dashoffset]="dashOffset()"
        />
      </svg>

      <div class="ring-center">
        <strong class="ring-val" [style.font-size.px]="valueFontSize()">{{ valueText() }}</strong>
        @if (subText()) {
          <span class="ring-sub">{{ subText() }}</span>
        }
      </div>
    </div>
    @if (label()) {
      <span class="ring-label">{{ label() }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
    }

    .ring-box {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .ring-svg {
      transform: rotate(-90deg);
      overflow: visible;

      &.tone-kcal .ring-progress {
        filter: drop-shadow(0 0 8px rgba(34, 197, 94, 0.48));
      }
      &.tone-protein .ring-progress {
        filter: drop-shadow(0 0 6px rgba(251, 113, 133, 0.42));
      }
      &.tone-carbs .ring-progress {
        filter: drop-shadow(0 0 6px rgba(249, 115, 22, 0.45));
      }
      &.tone-fat .ring-progress {
        filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.42));
      }
    }

    .ring-track {
      fill: none;
      stroke: var(--surface-hover);
    }

    .ring-progress {
      fill: none;
      stroke-linecap: round;
      transition: stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .ring-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      line-height: 1.1;
      pointer-events: none;
    }

    .ring-val {
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text);
    }

    .ring-sub {
      margin-top: 2px;
      font-size: 0.66rem;
      font-weight: 600;
      color: var(--text-muted);
    }

    .ring-label {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--text-muted);
    }
  `,
})
export class MacroRingComponent {
  readonly percent = input<number>(0);
  readonly size = input<number>(72);
  readonly strokeWidth = input<number>(6);
  readonly tone = input<RingTone>('kcal');
  readonly valueText = input<string>('');
  readonly subText = input<string>('');
  readonly label = input<string>('');

  readonly gradId = `itadaki-ring-${++ringCounter}`;

  readonly center = computed(() => this.size() / 2);
  readonly radius = computed(() => (this.size() - this.strokeWidth() * 2) / 2);
  readonly circumference = computed(() => 2 * Math.PI * this.radius());

  readonly clampedPercent = computed(() => Math.max(0, Math.min(100, this.percent())));
  readonly dashOffset = computed(
    () => this.circumference() * (1 - this.clampedPercent() / 100),
  );

  readonly valueFontSize = computed(() => Math.max(12, Math.round(this.size() * 0.21)));

  readonly colors = computed<{ start: string; end: string }>(() => {
    switch (this.tone()) {
      case 'kcal':
        return { start: '#2dd4bf', end: '#22c55e' };
      case 'protein':
        return { start: '#fb7185', end: '#f97316' };
      case 'carbs':
        return { start: '#fbbf24', end: '#f97316' };
      case 'fat':
        return { start: '#38bdf8', end: '#818cf8' };
    }
  });
}
