import { Injectable, OnDestroy, inject } from '@angular/core';
import { Subscription, interval } from 'rxjs';

import { MatchConsoleStateService } from './match-console-state.service';

@Injectable()
export class TimerService implements OnDestroy {
  private readonly state = inject(MatchConsoleStateService);
  private subscription?: Subscription;

  syncRunning(running: boolean): void {
    if (running) {
      if (this.subscription && !this.subscription.closed) {
        return;
      }

      this.subscription = interval(1000).subscribe(() => this.state.tick());
      return;
    }

    this.subscription?.unsubscribe();
    this.subscription = undefined;
  }

  start(): void {
    this.state.setRunning(true);
    this.syncRunning(true);
  }

  pause(): void {
    this.syncRunning(false);
    this.state.setRunning(false);
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
