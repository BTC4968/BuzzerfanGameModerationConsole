import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { readSafeStorage, writeSafeStorage } from '../storage/safe-storage';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'buzzer.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  private readonly _theme = signal<Theme>(this.readInitial());
  readonly theme = this._theme.asReadonly();
  readonly isDark = computed(() => this._theme() === 'dark');

  constructor() {
    effect(() => {
      const theme = this._theme();
      this.document.documentElement.dataset['theme'] = theme;
      writeSafeStorage(this.document.defaultView, STORAGE_KEY, theme);
    });
  }

  toggle(): void {
    this._theme.update((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  set(theme: Theme): void {
    this._theme.set(theme);
  }

  private readInitial(): Theme {
    const view = this.document.defaultView;

    const stored = readSafeStorage(view, STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }

    if (typeof view?.matchMedia === 'function') {
      try {
        if (view.matchMedia('(prefers-color-scheme: light)').matches) {
          return 'light';
        }
      } catch {
        // matchMedia present but query rejected; fall through to default.
      }
    }
    return 'dark';
  }
}
