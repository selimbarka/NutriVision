import {
  AfterViewInit,
  Component,
  effect,
  ElementRef,
  HostListener,
  input,
  model,
  signal,
  viewChildren,
} from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

import { ItadakiIcon } from './icons';

export interface SegmentedTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ItadakiIcon;
  badge?: string | number | null;
}

/**
 * Onglets segmentés avec pilule indicatrice qui glisse physiquement en spring sous l'onglet actif.
 */
@Component({
  selector: 'app-ui-segmented-tabs',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="seg-track" role="tablist">
      <div
        class="seg-indicator"
        [style.width.px]="indicatorWidth()"
        [style.transform]="'translateX(' + indicatorLeft() + 'px)'"
        [class.ready]="indicatorReady()"
      ></div>

      @for (tab of tabs(); track tab.id) {
        <button
          #tabBtn
          type="button"
          role="tab"
          class="seg-tab"
          [class.active]="active() === tab.id"
          [attr.aria-selected]="active() === tab.id"
          (click)="select(tab.id)"
        >
          @if (tab.icon; as ic) {
            <lucide-angular [img]="ic" [size]="15" [strokeWidth]="1.9" />
          }
          <span>{{ tab.label }}</span>
          @if (tab.badge !== undefined && tab.badge !== null) {
            <span class="seg-badge">{{ tab.badge }}</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 100%;
    }

    .seg-track {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 4px;
      border-radius: 999px;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
      max-width: 100%;
      overflow-x: auto;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .seg-indicator {
      position: absolute;
      top: 4px;
      bottom: 4px;
      left: 0;
      border-radius: 999px;
      background: var(--btn-primary-bg);
      box-shadow: 0 2px 10px -2px rgba(0, 0, 0, 0.28);
      opacity: 0;
      pointer-events: none;
      transition:
        transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        width 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.2s ease;

      &.ready {
        opacity: 1;
      }
    }

    .seg-tab {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      gap: 0.42rem;
      padding: 0.48rem 0.98rem;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: var(--text-muted);
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
      font-size: 0.83rem;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;
      transition: color 0.2s ease;

      &:hover {
        color: var(--text);
      }

      &.active {
        color: var(--btn-primary-fg);

        .seg-badge {
          background: color-mix(in srgb, var(--btn-primary-fg) 16%, transparent);
          color: var(--btn-primary-fg);
        }
      }
    }

    .seg-badge {
      padding: 0.08rem 0.42rem;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      background: var(--accent-soft);
      color: var(--accent-text);
    }

    @media (max-width: 640px) {
      .seg-tab {
        padding: 0.42rem 0.65rem;
        font-size: 0.77rem;
        gap: 0.3rem;
      }
    }
  `,
})
export class UiSegmentedTabsComponent<T extends string = string> implements AfterViewInit {
  readonly tabs = input.required<SegmentedTabItem<T>[]>();
  readonly active = model.required<T>();

  readonly tabBtns = viewChildren<ElementRef<HTMLButtonElement>>('tabBtn');

  readonly indicatorLeft = signal(0);
  readonly indicatorWidth = signal(0);
  readonly indicatorReady = signal(false);

  constructor() {
    effect(() => {
      this.active();
      this.tabs();
      queueMicrotask(() => this.measureActive());
    });
  }

  ngAfterViewInit(): void {
    this.measureActive();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.measureActive();
  }

  select(id: T): void {
    this.active.set(id);
  }

  private measureActive(): void {
    const list = this.tabs();
    const idx = list.findIndex((t) => t.id === this.active());
    const btn = this.tabBtns()[idx]?.nativeElement;
    if (!btn) return;
    this.indicatorLeft.set(btn.offsetLeft);
    this.indicatorWidth.set(btn.offsetWidth);
    this.indicatorReady.set(true);
  }
}
