import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { CommandPaletteService } from './command-palette.service';
import { Command } from './command.model';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './command-palette.component.html',
  styleUrl: './command-palette.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandPaletteComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly palette = inject(CommandPaletteService);

  @ViewChild('input') private inputRef?: ElementRef<HTMLInputElement>;
  @ViewChild('list') private listRef?: ElementRef<HTMLUListElement>;

  protected readonly activeIndex = signal(0);
  protected readonly isLoading = signal(false);

  protected readonly groupedResults = computed(() => {
    const grouped = new Map<string, Command[]>();
    for (const command of this.palette.filtered()) {
      const bucket = grouped.get(command.group) ?? [];
      bucket.push(command);
      grouped.set(command.group, bucket);
    }
    return Array.from(grouped, ([group, items]) => ({ group, items }));
  });

  constructor() {
    effect(() => {
      if (this.palette.isOpen()) {
        this.activeIndex.set(0);
        queueMicrotask(() => this.inputRef?.nativeElement.focus());
      }
    });

    effect(() => {
      this.palette.filtered();
      this.activeIndex.set(0);
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.palette.close());
  }

  ngAfterViewInit(): void {
    if (this.palette.isOpen()) {
      this.inputRef?.nativeElement.focus();
    }
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.palette.setQuery(value);
  }

  protected onSelect(command: Command): void {
    this.palette.run(command);
  }

  protected onBackdrop(): void {
    this.palette.close();
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    const modifier = event.ctrlKey || event.metaKey;
    if (modifier && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.palette.toggle();
      return;
    }

    if (!this.palette.isOpen()) return;

    const results = this.palette.filtered();

    if (event.key === 'Escape') {
      event.preventDefault();
      this.palette.close();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length > 0) {
        this.activeIndex.update((index) => (index + 1) % results.length);
        this.scrollActiveIntoView();
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length > 0) {
        this.activeIndex.update((index) => (index - 1 + results.length) % results.length);
        this.scrollActiveIntoView();
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const selected = results[this.activeIndex()];
      if (selected) {
        this.palette.run(selected);
      }
    }
  }

  protected isActive(command: Command): boolean {
    const flat = this.palette.filtered();
    return flat[this.activeIndex()]?.id === command.id;
  }

  private scrollActiveIntoView(): void {
    queueMicrotask(() => {
      const list = this.listRef?.nativeElement;
      if (!list) return;
      const active = list.querySelector<HTMLElement>('.command-palette__item--active');
      active?.scrollIntoView({ block: 'nearest' });
    });
  }
}
