import { Component, computed, input } from '@angular/core';

import { AnalysisSource } from '../../core/models/itadaki.models';

@Component({
  selector: 'app-source-badge',
  standalone: true,
  template: `<span class="badge" [class]="cssClass()">{{ label() }}</span>`,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 600;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }
    .initial {
      background: rgba(56, 189, 248, 0.16);
      color: var(--carbs);
    }
    .refined {
      background: rgba(245, 158, 11, 0.16);
      color: var(--fat);
    }
    .manual {
      background: var(--primary-soft);
      color: var(--primary-text);
    }
  `,
})
export class SourceBadgeComponent {
  readonly source = input.required<AnalysisSource>();

  readonly label = computed(() => {
    switch (this.source()) {
      case 'AI_INITIAL':
        return 'IA initiale';
      case 'AI_REFINED':
        return 'IA affinée';
      case 'USER_MANUAL':
        return 'Manuelle';
    }
  });

  readonly cssClass = computed(() => {
    switch (this.source()) {
      case 'AI_INITIAL':
        return 'initial';
      case 'AI_REFINED':
        return 'refined';
      case 'USER_MANUAL':
        return 'manual';
    }
  });
}
