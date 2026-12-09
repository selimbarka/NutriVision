import { Component, ElementRef, HostListener, input, viewChild } from '@angular/core';

/**
 * Carte interactive avec effet Spotlight qui suit le curseur (style Aceternity / Linear).
 */
@Component({
  selector: 'app-ui-spotlight-card',
  standalone: true,
  template: `
    <div
      #surface
      class="spotlight-card"
      [class.interactive]="interactive()"
      [class.hero]="tone() === 'hero'"
    >
      <div class="spotlight-layer" aria-hidden="true"></div>
      <div class="spotlight-content">
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .spotlight-card {
      position: relative;
      overflow: hidden;
      border-radius: var(--radius);
      border: 1px solid var(--border);
      background: var(--surface);
      box-shadow: var(--card-glow);
      transition: border-color 0.25s ease, transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);

      &.hero {
        background:
          radial-gradient(circle at 46% 52%, var(--aurora-sage), transparent 56%),
          radial-gradient(circle at 92% 10%, var(--aurora-orange), transparent 50%),
          var(--surface);
      }

      &.interactive:hover {
        border-color: rgba(249, 115, 22, 0.35);
        transform: translateY(-2px);
      }

      &:hover .spotlight-layer {
        opacity: 1;
      }
    }

    .spotlight-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.35s ease;
      background: radial-gradient(
        420px circle at var(--mx, 50%) var(--my, 50%),
        var(--spotlight-color),
        transparent 65%
      );
    }

    .spotlight-content {
      position: relative;
      z-index: 1;
    }
  `,
})
export class UiSpotlightCardComponent {
  readonly interactive = input<boolean>(false);
  readonly tone = input<'default' | 'hero'>('default');

  readonly surface = viewChild<ElementRef<HTMLDivElement>>('surface');

  @HostListener('pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    const el = this.surface()?.nativeElement;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }
}
