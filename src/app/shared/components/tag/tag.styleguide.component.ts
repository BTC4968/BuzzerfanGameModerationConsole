import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TagComponent } from './tag.component';

@Component({
  selector: 'app-tag-styleguide',
  standalone: true,
  imports: [TagComponent],
  templateUrl: './tag.styleguide.component.html',
  styleUrl: './tag.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagStyleguideComponent {


  readonly selectedTag = signal<string | null>(null);
  readonly selectedSmallTag = signal<string | null>(null);

  toggleTag(tag: string): void {
    this.selectedTag.set(this.selectedTag() === tag ? null : tag);
  }

  toggleSmallTag(tag: string): void {
    this.selectedSmallTag.set(this.selectedSmallTag() === tag ? null : tag);
  }

  interactiveCode = `<app-tag
  label="Tag"
  icon="favorite"
  [selected]="selectedTag() === 'tag1'"
  (selectedChange)="toggleTag('tag1')"
/>`;
  smallInteractiveCode = `<app-tag
  label="Name"
  size="small"
  variant="filled"
  [selected]="selectedSmallTag() === 'tag1'"
  (selectedChange)="toggleSmallTag('tag1')"
/>`;
}