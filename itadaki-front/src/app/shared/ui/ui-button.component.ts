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
      border-radius: 999px;
      border: 1px solid transparent;
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
      font-weight: 600;
      letter-spacing: -0.015em;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
      text-decoration: none;
      transition:
        background 0.18s ease,
        border-color 0.18s ease,
        box-shadow 0.22s ease,
        color 0.18s ease,
        transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);

      &.full {
        width: 100%;
      }

      &:disabled {
        opacity: 0.42;
        cursor: not-allowed;
        pointer-events: none;
      }

      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 3px var(--btn-focus-ring);
      }

      &:hover:not(:disabled) {
        transform: translateY(-1px);

        .btn-ico.right {
          transform: translateX(3px);
        }
      }

      &:active:not(:disabled) {
        transform: translateY(0) scale(0.97);
      }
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
      padding: 0.44rem 0.92rem;
      font-size: 0.8rem;
    }
    .size-md {
      padding: 0.62rem 1.25rem;
      font-size: 0.86rem;
    }
    .size-lg {
      padding: 0.78rem 1.55rem;
      font-size: 0.92rem;
    }

    /* Variants — Minimal High-Contrast Pill (Apple / Vercel / OpenAI) */
    .variant-primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-fg);
      border-color: var(--btn-primary-bg);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);

      &:hover:not(:disabled) {
        background: var(--btn-primary-hover);
        border-color: var(--btn-primary-hover);
        box-shadow: var(--btn-primary-shadow);
      }
    }

    .variant-sage {
      background: var(--primary-soft);
      color: var(--primary-text);
      border-color: rgba(52, 211, 153, 0.32);

      &:hover:not(:disabled) {
        background: rgba(52, 211, 153, 0.22);
        border-color: rgba(52, 211, 153, 0.55);
      }
    }

    .variant-secondary {
      background: var(--btn-secondary-bg);
      color: var(--text);
      border-color: var(--border-strong);
      backdrop-filter: blur(12px);

      &:hover:not(:disabled) {
        background: var(--btn-secondary-hover);
        border-color: var(--btn-secondary-hover-border);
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
      background: transparent;
      color: var(--rose);
      border-color: rgba(239, 68, 68, 0.28);

      &:hover:not(:disabled) {
        background: var(--rose-soft);
        border-color: rgba(239, 68, 68, 0.55);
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
