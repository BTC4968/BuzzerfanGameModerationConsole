import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TabComponent } from './tab.component';

@Component({
  selector: 'app-tab-styleguide',
  standalone: true,
  imports: [TabComponent],
  templateUrl: './tab.styleguide.component.html',
  styleUrl: './tab.styleguide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabStyleguideComponent {

  readonly activeTab = signal<string>('tab1');
  
  readonly activeTabIcon = signal<string>('setting1');

  readonly activeTabText = signal<string>('text1');

  setActive(tab: string): void {
    this.activeTab.set(tab);
  }
  
  setActiveText(tab: string): void {
    this.activeTabText.set(tab);
  }

  setActiveIcon(tab:string): void {
    this.activeTabIcon.set(tab);
  }
  interactiveCode = `<app-tab label="Tab 1" [active]="activeTab() === 'tab1'" (click)="setActive('tab1')" />`;

  interactiveCodeAccent = `<app-tab variant="accent" label="Text" [active]="activeTabText() === 'text'" (click)="setActiveText('text')" />`;

  interactiveCodeIcon = `<app-tab icon="settings" [active]="activeTabIcon() === 'setting1'" (click)="setActiveIcon('setting1')" />`;
}