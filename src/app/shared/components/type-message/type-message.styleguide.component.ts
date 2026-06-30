import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TypeMessageComponent } from './type-message.component';

/**
 * TypeMessageStyleguideComponent - Styleguide showcase for the TypeMessageComponent
 * Demonstrates all states and variations of the message composer
 */
@Component({
  selector: 'app-type-message-styleguide',
  standalone: true,
  imports: [TypeMessageComponent],
  templateUrl: './type-message.styleguide.component.html',
  styleUrl: './type-message.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypeMessageStyleguideComponent {
  readonly messageText1 = signal<string>('');
  readonly messageText2 = signal<string>('Hello! How are you?');
  readonly messageText3 = signal<string>('');

  readonly emptyUserCode = `<app-type-message
  [userName]="''"
  [(messageText)]="messageText()"
  (addAttachClick)="onAddAttach()"
  (uploadFileClick)="onUploadFile()"
  (emojiClick)="onEmojiClick()"
/>`;

  readonly withUserCode = `<app-type-message
  [userName]="'James Bond'"
  [(messageText)]="messageText()"
  (addAttachClick)="onAddAttach()"
  (uploadFileClick)="onUploadFile()"
  (emojiClick)="onEmojiClick()"
/>`;

  readonly withTextCode = `<app-type-message
  [userName]="'Alice Smith'"
  [(messageText)]="messageText()"
  (addAttachClick)="onAddAttach()"
  (uploadFileClick)="onUploadFile()"
  (emojiClick)="onEmojiClick()"
/>`;

  onAddAttach(): void {
    console.log('Add/Attach button clicked');
  }

  onUploadFile(): void {
    console.log('Upload file button clicked');
  }

  onEmojiClick(): void {
    console.log('Emoji picker button clicked');
  }
}
