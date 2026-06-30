import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';

import { TranslatePipe } from '../../../shared/i18n/translate.pipe';

const DEFAULT_ACCEPT = 'image/png,image/jpeg,image/webp';
const DEFAULT_MAX_SIZE_MB = 8;
const BYTES_PER_MB = 1024 * 1024;

interface SelectedFile {
  file: File;
  previewUrl: string;
}

@Component({
  selector: 'app-file-picker',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './file-picker.component.html',
  styleUrl: './file-picker.component.scss',
})
export class FilePickerComponent {
  readonly accept = input<string>(DEFAULT_ACCEPT);
  readonly maxSizeMb = input<number>(DEFAULT_MAX_SIZE_MB);

  readonly fileSelected = output<File>();
  readonly fileCleared = output<void>();

  protected readonly selected = signal<SelectedFile | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly isDragging = signal(false);

  protected readonly hasSelection = computed(() => this.selected() !== null);
  protected readonly maxSizeLabel = computed(() => `${this.maxSizeMb()} MB`);

  protected onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file !== null) {
      this.acceptFile(file);
    }
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file !== null) {
      this.acceptFile(file);
    }
  }

  protected onClear(): void {
    const current = this.selected();
    if (current !== null) {
      URL.revokeObjectURL(current.previewUrl);
    }
    this.selected.set(null);
    this.error.set(null);
    this.fileCleared.emit();
  }

  private acceptFile(file: File): void {
    const validationError = this.validate(file);
    if (validationError !== null) {
      this.error.set(validationError);
      return;
    }

    const previous = this.selected();
    if (previous !== null) {
      URL.revokeObjectURL(previous.previewUrl);
    }

    this.error.set(null);
    this.selected.set({
      file,
      previewUrl: URL.createObjectURL(file),
    });
    this.fileSelected.emit(file);
  }

  private validate(file: File): string | null {
    const allowed = this.accept()
      .split(',')
      .map((type) => type.trim().toLowerCase());
    if (!allowed.includes(file.type.toLowerCase())) {
      return `Unsupported file type. Allowed: PNG, JPEG, WEBP.`;
    }

    const maxBytes = this.maxSizeMb() * BYTES_PER_MB;
    if (file.size > maxBytes) {
      return `File exceeds ${this.maxSizeMb()} MB limit.`;
    }

    return null;
  }
}
