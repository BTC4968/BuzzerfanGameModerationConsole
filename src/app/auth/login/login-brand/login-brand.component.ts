import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

type LoginBrandVariant = 'chooser' | 'email';

@Component({
  selector: 'app-login-brand',
  standalone: true,
  templateUrl: './login-brand.component.html',
  styleUrl: './login-brand.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginBrandComponent {
  @Input() variant: LoginBrandVariant = 'chooser';
}
