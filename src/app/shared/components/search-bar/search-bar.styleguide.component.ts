import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SearchBarComponent } from './search-bar.component';

@Component({
  selector: 'app-search-bar-styleguide',
  standalone: true,
  imports: [SearchBarComponent],
  templateUrl: './search-bar.styleguide.component.html',
  styleUrl: './search-bar.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBarStyleguideComponent {
  readonly searchValue = signal<string>('');

  snippet = `<app-search-bar 
  [(value)]="searchValue">
</app-search-bar>`;
}
