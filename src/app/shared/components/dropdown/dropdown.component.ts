import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model, signal } from '@angular/core';

export interface DropdownOption {
  value: string;
  label: string;
}

/**
 * DropdownComponent - A controlled dropdown/select component.
 */
@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [],
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeDropdown()',
  },
})
export class DropdownComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly options = input<DropdownOption[]>([]);
  readonly selectedValue = model<string>('');
  readonly placeholder = input<string>('Select an option');
  readonly size = input<'big' | 'small'>('big');
  readonly disabled = input<boolean>(false);
  readonly isOpen = signal<boolean>(false);

  toggleDropdown(): void {
    if (!this.disabled()) {
      this.isOpen.set(!this.isOpen());
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.closeDropdown();
    }
  }

  closeDropdown(): void {
    this.isOpen.set(false);
  }

  selectOption(option: DropdownOption): void {
    this.selectedValue.set(option.value);
    this.closeDropdown();
  }

  getDisplayText(): string {
    const value = this.selectedValue();
    const option = this.options().find(opt => opt.value === value);
    return option?.label || this.placeholder();
  }
}
