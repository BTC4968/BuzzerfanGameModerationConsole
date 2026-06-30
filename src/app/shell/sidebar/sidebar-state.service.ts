import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

import { readSafeStorage, writeSafeStorage } from '../storage/safe-storage';

const STORAGE_KEY = 'buzzer.sidebar.collapsed';

@Injectable({ providedIn: 'root' })
export class SidebarStateService {
  private readonly document = inject(DOCUMENT);

  private readonly _collapsed = signal<boolean>(this.readInitial());
  readonly collapsed = this._collapsed.asReadonly();

  constructor() {
    effect(() => {
      const collapsed = this._collapsed();
      writeSafeStorage(this.document.defaultView, STORAGE_KEY, String(collapsed));
    });
  }

  toggle(): void {
    this._collapsed.update((current) => !current);
  }

  set(collapsed: boolean): void {
    this._collapsed.set(collapsed);
  }

  private readInitial(): boolean {
    const stored = readSafeStorage(this.document.defaultView, STORAGE_KEY);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
    return false;
  }
}
