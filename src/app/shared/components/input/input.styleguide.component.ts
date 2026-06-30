import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { InputComponent } from './input.component';

@Component({
  selector: 'app-input-styleguide',
  standalone: true,
  imports: [InputComponent],
  templateUrl: './input.styleguide.component.html',
  styleUrl: './input.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputStyleguideComponent {
  readonly inputValue = signal<string>('');

  basicCode = `<app-input 
  placeholder="Placeholder"
  state="default"
  [(value)]="inputValue">
</app-input>`;

  successCode = `<app-input 
  placeholder="Placehoder"
  state="success"
  helperText="Hint"
  [(value)]="inputValue">
</app-input>`;

  errorCode = `<app-input 
  placeholder="Placeholder"
  state="error"
  helperText="Hint"
  [(value)]="inputValue">
</app-input>`;

  disabledCode = `<app-input 
  placeholder="This input is disabled"
  [disabled]="true"
  helperText="This input cannot be edited"
  [(value)]="inputValue">
</app-input>`;
}
