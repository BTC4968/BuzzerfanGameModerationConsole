import { ChangeDetectionStrategy, Component, input, output, model, computed } from '@angular/core';

/**
 * TypeMessageComponent - A message composer with action buttons.
 */
@Component({
  selector: 'app-type-message',
  standalone: true,
  imports: [],
  templateUrl: './type-message.component.html',
  styleUrl: './type-message.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypeMessageComponent {
  readonly userName = input<string>('');
  readonly ariaLabel = input<string>('Close message composer');
  readonly messageText = model<string>('');
  readonly addAttachClick = output<void>();
  readonly uploadFileClick = output<void>();
  readonly emojiClick = output<void>();
  readonly iconMap: Record<'empty' | 'filled', string> = {
    empty: 'mic',
    filled: 'arrow_forward',
  };
  readonly hasMessage = computed(() => this.messageText().trim().length > 0);

  onAddAttach(): void {
    this.addAttachClick.emit();
  }

  onUploadFile(): void {
    this.uploadFileClick.emit();
  }

  onEmojiPicker(): void {
    this.emojiClick.emit();
  }
}
