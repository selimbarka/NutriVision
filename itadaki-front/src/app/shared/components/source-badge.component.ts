import { Component, computed, input } from '@angular/core';
import { TuiBadge } from '@taiga-ui/kit';

import { AnalysisSource } from '../../core/models/itadaki.models';

@Component({
  selector: 'app-source-badge',
  standalone: true,
  imports: [TuiBadge],
  template: `<span tuiBadge size="s" [appearance]="appearance()" [class]="cssClass()">{{ label() }}</span>`,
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

  readonly appearance = computed(() => {
    switch (this.source()) {
      case 'AI_INITIAL':
        return 'info';
      case 'AI_REFINED':
        return 'warning';
      case 'USER_MANUAL':
        return 'positive';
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
