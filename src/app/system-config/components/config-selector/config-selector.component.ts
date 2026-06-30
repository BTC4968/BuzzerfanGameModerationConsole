import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Configuration } from '../../models/configuration.model';
import { I18nService } from '../../../shared/i18n/i18n.service';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

@Component({
  selector: 'app-config-selector',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: './config-selector.component.html',
  styleUrl: './config-selector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigSelectorComponent {
  readonly configurations = input.required<readonly Configuration[]>();
  readonly selectedId = input<string | null>(null);
  readonly disabled = input(false);
  readonly pick = output<Configuration>();

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly i18n = inject(I18nService);

  protected readonly query = signal('');
  protected readonly open = signal(false);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close();
    }
  }

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length === 0) {
      return this.configurations();
    }
    return this.configurations().filter(
      (c) =>
        c.key.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    );
  });

  protected readonly selectedLabel = computed(() => {
    const id = this.selectedId();
    const fallback = this.i18n.translate('systemConfig.selector.choose');
    if (!id) {
      return fallback;
    }
    return this.configurations().find((c) => c.id === id)?.key ?? fallback;
  });

  protected toggle(): void {
    if (this.disabled()) {
      return;
    }
    this.open.update((value) => !value);
  }

  protected choose(configuration: Configuration): void {
    this.pick.emit(configuration);
    this.close();
  }

  private close(): void {
    this.open.set(false);
    this.query.set('');
  }

  protected onQueryInput(value: string): void {
    this.query.set(value);
  }

  protected trackById(_index: number, item: Configuration): string {
    return item.id;
  }
}
