import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { TUI_DARK_MODE } from '@taiga-ui/core';

export type AppTheme = 'dark' | 'light';

const STORAGE_KEY = 'itadaki-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly tuiDarkMode = inject(TUI_DARK_MODE, { optional: true });

  readonly theme = signal<AppTheme>(this.loadInitialTheme());

  constructor() {
    effect(() => {
      const current = this.theme();
      this.doc.documentElement.setAttribute('data-theme', current);
      this.tuiDarkMode?.set(current === 'dark');

      const themeColor = this.doc.querySelector('meta[name="theme-color"]');
      if (themeColor) {
        themeColor.setAttribute('content', current === 'dark' ? '#121212' : '#ffffff');
      }
      try {
        localStorage.setItem(STORAGE_KEY, current);
      } catch {
        // Ignore storage errors in restricted contexts
      }
    });
  }

  toggle(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  private loadInitialTheme(): AppTheme {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore
    }
    return 'dark';
  }
}
