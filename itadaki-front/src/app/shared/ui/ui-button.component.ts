import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { animate } from 'motion';

import { ItadakiIcon } from './icons';

export type UiButtonVariant = 'primary' | 'sage' | 'secondary' | 'ghost' | 'danger';
export type UiButtonSize = 'sm' | 'md' | 'lg';

/**
 * Bouton tactile du Design System Itadaki :
 * - Primary : dégradé Corail/Orange vibrant + filet supérieur lumineux + balayage sheen au survol
 * - Secondary : verre dépoli avec bordure réactive
 * - Micro-animation spring (Motion One) au clic + glissement subtil d'icône Lucide
 */
@Component({
  selector: 'app-ui-button',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, LucideAngularModule],
  template: `
    <ng-template #projectedLabel><ng-content /></ng-template>

    @if (routerLink(); as link) {
      <a
        #btnEl
        [routerLink]="link"
        class="ui-btn"
        [class]="'ui-btn variant-' + variant() + ' size-' + size() + (fullWidth() ? ' full' : '')"
        (click)="onPress($event)"
      >
        <span class="sheen" aria-hidden="true"></span>
        @if (icon(); as ic) {
          <lucide-angular class="btn-ico left" [img]="ic" [size]="iconSize()" [strokeWidth]="1.9" />
        }
        <span class="btn-label"><ng-container [ngTemplateOutlet]="projectedLabel" /></span>
        @if (trailingIcon(); as tic) {
          <lucide-angular class="btn-ico right" [img]="tic" [size]="iconSize()" [strokeWidth]="1.9" />
        }
      </a>
    } @else {
      <button
        #btnEl
        [type]="type()"
        [disabled]="disabled()"
        class="ui-btn"
        [class]="'ui-btn variant-' + variant() + ' size-' + size() + (fullWidth() ? ' full' : '')"
        (click)="onPress($event)"
      >
        <span class="sheen" aria-hidden="true"></span>
        @if (icon(); as ic) {
          <lucide-angular class="btn-ico left" [img]="ic" [size]="iconSize()" [strokeWidth]="1.9" />
        }
        <span class="btn-label"><ng-container [ngTemplateOutlet]="projectedLabel" /></span>
        @if (trailingIcon(); as tic) {
          <lucide-angular class="btn-ico right" [img]="tic" [size]="iconSize()" [strokeWidth]="1.9" />
        }
      </button>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    :host(.block-btn) {
      display: flex;
      width: 100%;
    }

    .ui-btn {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.48rem;
      border-radius: 13px;
      border: 1px solid transparent;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
      font-weight: 600;
      letter-spacing: -0.01em;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
      text-decoration: none;
      transition:
        background 0.2s ease,
        border-color 0.2s ease,
        box-shadow 0.22s ease,
        color 0.2s ease,
        transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);

      &.full {
        width: 100%;
      }

      &:disabled {
        opacity: 0.48;
        cursor: not-allowed;
        pointer-events: none;
      }

      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 3px var(--accent-soft);
      }

      &:hover:not(:disabled) {
        transform: translateY(-1px);

        .sheen {
          transform: translateX(130%) skewX(-20deg);
        }
        .btn-ico.right {
          transform: translateX(3px);
        }
      }

      &:active:not(:disabled) {
        transform: translateY(0) scale(0.975);
      }
    }

    .sheen {
      position: absolute;
      inset: 0 auto 0 -60%;
      width: 45%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent);
      transform: translateX(-100%) skewX(-20deg);
      transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: none;
    }

    .btn-ico {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .btn-label {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }

    /* Sizes */
    .size-sm {
      padding: 0.42rem 0.82rem;
      font-size: 0.8rem;
      border-radius: 10px;
    }
    .size-md {
      padding: 0.62rem 1.15rem;
      font-size: 0.87rem;
      border-radius: 13px;
    }
    .size-lg {
      padding: 0.78rem 1.4rem;
      font-size: 0.94rem;
      border-radius: 15px;
    }

    /* Variants */
    .variant-primary {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.14);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.3),
        0 8px 22px -6px rgba(249, 115, 22, 0.55);

      &:hover:not(:disabled) {
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.38),
          0 12px 28px -6px rgba(249, 115, 22, 0.68);
      }
    }

    .variant-sage {
      background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
      color: #052014;
      border-color: rgba(255, 255, 255, 0.18);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.35),
        0 8px 22px -6px rgba(52, 211, 153, 0.48);

      [data-theme='light'] & {
        color: #ffffff;
      }
    }

    .variant-secondary {
      background: var(--surface-subtle);
      color: var(--text);
      border-color: var(--border-strong);
      backdrop-filter: blur(10px);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);

      &:hover:not(:disabled) {
        background: var(--surface-hover);
        border-color: rgba(249, 115, 22, 0.38);
      }
    }

    .variant-ghost {
      background: transparent;
      color: var(--text-muted);
      border-color: transparent;

      &:hover:not(:disabled) {
        background: var(--surface-hover);
        color: var(--text);
      }
    }

    .variant-danger {
      background: var(--rose-soft);
      color: var(--rose);
      border-color: rgba(239, 68, 68, 0.24);

      &:hover:not(:disabled) {
        background: var(--danger);
        color: #ffffff;
        box-shadow: 0 8px 18px -6px rgba(239, 68, 68, 0.45);
      }
    }
  `,
})
export class UiButtonComponent {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input<boolean>(false);
  readonly fullWidth = input<boolean>(false);
  readonly icon = input<ItadakiIcon | null>(null);
  readonly trailingIcon = input<ItadakiIcon | null>(null);
  readonly routerLink = input<string | unknown[] | null>(null);

  readonly pressed = output<MouseEvent>();

  readonly btnEl = viewChild<ElementRef<HTMLElement>>('btnEl');

  iconSize(): number {
    if (this.size() === 'sm') return 14;
    if (this.size() === 'lg') return 18;
    return 16;
  }

  onPress(event: MouseEvent): void {
    if (this.disabled()) return;
    const el = this.btnEl()?.nativeElement;
    if (el) {
      animate(el, { scale: [0.96, 1] }, { duration: 0.22, ease: [0.22, 1, 0.36, 1] });
    }
    this.pressed.emit(event);
  }
}
