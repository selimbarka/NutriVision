import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

import { ItadakiApiService } from './core/services/itadaki-api.service';
import { ThemeService } from './core/services/theme.service';
import { WorkspaceStateService } from './core/services/workspace-state.service';
import { ITADAKI_ICONS } from './shared/ui/icons';
import { UiButtonComponent } from './shared/ui/ui-button.component';

@Component({
  selector: 'app-root',
  imports: [
    DecimalPipe,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    UiButtonComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  private readonly api = inject(ItadakiApiService);
  private readonly router = inject(Router);

  readonly icons = ITADAKI_ICONS;
  readonly themeService = inject(ThemeService);
  readonly workspace = inject(WorkspaceStateService);

  readonly sidebarOpen = signal(true);
  readonly mobileOpen = signal(false);

  ngOnInit(): void {
    this.workspace.refreshAll();
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }

  budgetPercent(): number {
    const b = this.workspace.todayBudget();
    if (!b || b.targets.targetCalories <= 0) return 0;
    return Math.min(100, Math.round((b.consumedCalories / b.targets.targetCalories) * 100));
  }

  deleteMealFromSidebar(event: Event, id: number): void {
    event.preventDefault();
    event.stopPropagation();
    if (!confirm('Supprimer cette conversation et son repas ?')) return;
    this.api.deleteMeal(id).subscribe({
      next: () => {
        this.workspace.removeMeal(id);
        if (this.router.url === `/chat/${id}`) {
          void this.router.navigateByUrl('/chat');
        }
      },
    });
  }
}
