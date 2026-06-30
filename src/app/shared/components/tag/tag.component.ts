import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface TagOption {
  id: string;
  label: string;
}

/**
 * TagComponent - A selectable tag for marking or categorizing content.
 */
@Component({
  selector: 'app-tag',
  standalone: true,
  imports: [],
  templateUrl: './tag.component.html',
  styleUrl: './tag.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagComponent {
  readonly label = input.required<string>();
  readonly icon = input<string | null>(null);
  readonly selected = model(false);
  readonly disabled = input(false);
  readonly size = input<'default' | 'small'>('default');
  readonly variant = input<'outline' | 'filled'>('outline');
  readonly ariaLabel = input<string | null>(null);

  protected toggle(): void {
    if (!this.disabled()) {
      this.selected.set(!this.selected());
    }
  }
}