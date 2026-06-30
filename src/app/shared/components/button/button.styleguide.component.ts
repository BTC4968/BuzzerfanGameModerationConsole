import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ButtonComponent } from './button.component';

@Component({
  selector: 'app-button-styleguide',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './button.styleguide.component.html',
  styleUrl: './button.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonStyleguideComponent {
  // Button Code Examples
  primaryDefaultCode = `<app-button variant="primary" size="default" widthMode="full">
  Button
</app-button>

<app-button variant="primary" size="default" widthMode="fixed" [disabled]="true">
  Button
</app-button>`;

  primaryWithIconCode = `<app-button 
  variant="primary" 
  size="default" 
  widthMode="full"
  icon="open_in_new">
  Button
</app-button>

<app-button 
  variant="primary" 
  size="default" 
  widthMode="fixed" 
  icon="open_in_new" 
  [disabled]="true">
  Button
</app-button>`;

  secondaryDefaultCode = `<app-button variant="secondary" size="default" widthMode="full">
  Button
</app-button>

<app-button variant="secondary" size="default" [disabled]="true" widthMode="fixed">
  Disabled
</app-button>`;

  secondaryWithIconCode = `<app-button 
  variant="secondary" 
  size="default" 
  widthMode="full"
  icon="open_in_new">
  Button
</app-button>

<app-button 
  variant="secondary" 
  size="default" 
  [disabled]="true" 
  widthMode="fixed"
  icon="open_in_new">
  Disabled
</app-button>`;

  primarySmallCode = `<app-button variant="primary" size="small" widthMode="full">
  Button
</app-button>

<app-button variant="primary" size="small" [disabled]="true" widthMode="fixed">
  Button
</app-button>`;

  primarySmallWithIconCode = `<app-button 
  variant="primary" 
  size="small" 
  widthMode="full"
  icon="open_in_new">
  Button
</app-button>

<app-button 
  variant="primary" 
  size="small" 
  widthMode="fixed" 
  icon="open_in_new" 
  [disabled]="true">
  Button
</app-button>`;

  secondarySmallCode = `<app-button variant="secondary" size="small" widthMode="full">
  Button
</app-button>

<app-button variant="secondary" size="small" [disabled]="true" widthMode="fixed">
  Disabled
</app-button>`;

  secondarySmallWithIconCode = `<app-button 
  variant="secondary" 
  size="small" 
  icon="open_in_new" 
  widthMode="full">
  Button
</app-button>

<app-button 
  variant="secondary" 
  size="small" 
  [disabled]="true" 
  widthMode="fixed" 
  icon="open_in_new">
  Disabled
</app-button>`;

  badgeCode = `<app-button type="badge" icon="assets/icons/bolt.svg">
  Button
</app-button>

<app-button type="badge" icon="assets/icons/bolt.svg" [disabled]="true">
  Button
</app-button>`;

  listCode = `<app-button type="list">
  Text
</app-button>

<app-button type="list" [disabled]="true">
  Text
</app-button>`;

  listSecondaryCode = `<app-button type="list" variant="secondary">
  Text
</app-button>

<app-button type="list" variant="secondary" [disabled]="true">
  Text
</app-button>`;

  smallRoundCode = `<app-button size="small" [isRound]="true">
  Button
</app-button>

<app-button size="small" [isRound]="true" [disabled]="true">
  Button
</app-button>`;

  smallRoundSecondaryCode = `<app-button size="small" [isRound]="true" variant="secondary">
  Text
</app-button>

<app-button size="small" [isRound]="true" variant="secondary" [disabled]="true">
  Text
</app-button>`;

  smallRoundWithIconCode = `<app-button 
  size="small" 
  [isRound]="true" 
  icon="open_in_new">
  Button
</app-button>

<app-button 
  size="small" 
  [isRound]="true" 
  [disabled]="true" 
  icon="open_in_new">
  Button
</app-button>`;

  smallRoundSecondaryWithIconCode = `<app-button 
  size="small" 
  [isRound]="true" 
  variant="secondary" 
  icon="open_in_new">
  Text
</app-button>

<app-button 
  size="small" 
  [isRound]="true" 
  variant="secondary" 
  [disabled]="true" 
  icon="open_in_new">
  Text
</app-button>`;
}
