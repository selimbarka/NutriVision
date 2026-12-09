import { Component, effect, input, signal } from '@angular/core';
import { animate } from 'motion';

/**
 * Compteur numérique animé (Motion One) avec chiffres tabulaires pour calories & macros.
 */
@Component({
  selector: 'app-ui-animated-number',
  standalone: true,
  template: `<span class="tabular-nums">{{ formatted() }}</span>`,
})
export class UiAnimatedNumberComponent {
  readonly value = input<number>(0);
  readonly decimals = input<number>(0);

  readonly displayed = signal(0);
  private current = 0;

  constructor() {
    effect(() => {
      const target = Number.isFinite(this.value()) ? this.value() : 0;
      const from = this.current;
      this.current = target;
      if (Math.abs(target - from) < 0.01) {
        this.displayed.set(target);
        return;
      }
      animate(from, target, {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
        onUpdate: (latest) => this.displayed.set(latest),
      });
    });
  }

  formatted(): string {
    return this.displayed().toLocaleString('fr-FR', {
      minimumFractionDigits: this.decimals(),
      maximumFractionDigits: this.decimals(),
    });
  }
}
