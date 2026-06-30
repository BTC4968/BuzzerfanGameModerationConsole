import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  Renderer2,
  ViewChild,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonStyleguideComponent } from '../shared/components/button/button.styleguide.component';
import { SearchBarStyleguideComponent } from '../shared/components/search-bar/search-bar.styleguide.component';
import { InputStyleguideComponent } from '../shared/components/input/input.styleguide.component';
import { DropdownStyleguideComponent } from '../shared/components/dropdown/dropdown.styleguide.component';
import { SegmentedButtonStyleguideComponent } from '../shared/components/segmented-button/segmented-button.styleguide.component';
import { ChipStyleguideComponent } from '../shared/components/chip/chip.styleguide.component';
import { NavBarIconStyleguideComponent } from '../shared/components/nav-bar-icon/nav-bar-icon.styleguide.component';
import { TabStyleguideComponent } from '../shared/components/tab/tab.styleguide.component';
import { TagStyleguideComponent } from '../shared/components/tag/tag.styleguide.component';
import { RadioButtonStyleguideComponent } from '../shared/components/radio-button/radio-button.styleguide.component';
import { CheckboxStyleguideComponent } from '../shared/components/checkbox/checkbox.styleguide.component';
import { SwitchStyleguideComponent } from '../shared/components/switch/switch.styleguide.component';
import { TypeMessageStyleguideComponent } from '../shared/components/type-message/type-message.styleguide.component';
import { LineChartStyleguideComponent } from '../shared/components/charts/line-chart/line-chart.styleguide.component';
import { BarChartStyleguideComponent } from '../shared/components/charts/bar-chart/bar-chart.styleguide.component';
import { PieChartStyleguideComponent } from '../shared/components/charts/pie-chart/pie-chart.styleguide.component';
import { AreaChartStyleguideComponent } from '../shared/components/charts/area-chart/area-chart.styleguide.component';
import { provideEcharts } from '../shared/components/charts/echarts.provider';

interface ComponentItem {
  id: string;
  label: string;
  group?: string;
}

type ViewMode = 'preview' | 'code';

@Component({
  selector: 'app-style-guide',
  standalone: true,
  imports: [
    CommonModule,
    ButtonStyleguideComponent,
    SearchBarStyleguideComponent,
    InputStyleguideComponent,
    DropdownStyleguideComponent,
    SegmentedButtonStyleguideComponent,
    ChipStyleguideComponent,
    NavBarIconStyleguideComponent,
    TabStyleguideComponent,
    TagStyleguideComponent,
    RadioButtonStyleguideComponent,
    CheckboxStyleguideComponent,
    SwitchStyleguideComponent,
    TypeMessageStyleguideComponent,
    LineChartStyleguideComponent,
    BarChartStyleguideComponent,
    PieChartStyleguideComponent,
    AreaChartStyleguideComponent
  ],
  providers: [provideEcharts()],
  templateUrl: './style-guide.component.html',
  styleUrl: './style-guide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class StyleGuideComponent implements OnDestroy {
  private readonly renderer = inject(Renderer2);

  readonly selectedComponent = signal<string>('button');
  readonly viewMode = signal<ViewMode>('preview');
  readonly expandedGroups = signal<Set<string>>(new Set(['Data Entry']));
  readonly selectedGroup = signal<string>('Data Entry');
  readonly isMobileView = signal<boolean>(false);
  readonly dropdownPos = signal<{ top: number; left: number; width: number } | null>(null);

  @ViewChild('showcase') private readonly showcase?: ElementRef<HTMLElement>;

  private scrollListener?: () => void;

  constructor() {
    // Inject a copy button into the top-right of each rendered code block.
    // Re-runs whenever the selected component changes (new code blocks appear).
    effect(() => {
      this.selectedComponent();
      setTimeout(() => this.decorateCodeBlocks(), 0);
    });
  }

  readonly components: ComponentItem[] = [
    // Data Entry
    { id: 'input', label: 'Input', group: 'Data Entry' },
    { id: 'search-bar', label: 'Search Bar', group: 'Data Entry' },
    { id: 'dropdown', label: 'Dropdown', group: 'Data Entry' },
    { id: 'type-message', label: 'Type Message', group: 'Data Entry' },
    // Buttons
    { id: 'button', label: 'Button', group: 'Buttons' },
    { id: 'segmented-button', label: 'Segmented Button', group: 'Buttons' },
    // Toggles
    { id: 'radiobtn', label: 'RadioButton', group: 'Toggles' },
    { id: 'checkbox', label: 'Checkbox', group: 'Toggles' },
    { id: 'switch', label: 'Switch', group: 'Toggles' },
    // Navigation
    { id: 'tab', label: 'Tab', group: 'Navigation' },
    { id: 'nav-bar-icon', label: 'Nav-Bar-Icon', group: 'Navigation' },
    // Labels
    { id: 'chip', label: 'Chip', group: 'Labels' },
    { id: 'tag', label: 'Tag', group: 'Labels' },
    // Charts
    { id: 'line-chart', label: 'Line Chart', group: 'Charts' },
    { id: 'area-chart', label: 'Area Chart', group: 'Charts' },
    { id: 'bar-chart', label: 'Bar Chart', group: 'Charts' },
    { id: 'pie-chart', label: 'Pie & Donut', group: 'Charts' },
  ];

  readonly componentGroups = computed(() => {
    const groups = new Map<string, ComponentItem[]>();
    const groupOrder = ['Data Entry', 'Buttons', 'Toggles', 'Navigation', 'Labels', 'Charts'];
    
    for (const component of this.components) {
      const group = component.group || 'Other';
      if (!groups.has(group)) {
        groups.set(group, []);
      }
      groups.get(group)!.push(component);
    }

    return groupOrder.map(name => ({
      name,
      items: groups.get(name) || []
    }));
  });

  readonly selectedLabel = computed(
    () => this.components.find((item) => item.id === this.selectedComponent())?.label ?? '',
  );

  selectComponent(id: string): void {
    this.selectedComponent.set(id);
    this.viewMode.set('preview');
    this.selectedGroup.set('');
    this.dropdownPos.set(null);
    this.removeScrollListener();
  }

  isComponentSelected(id: string): boolean {
    return this.selectedComponent() === id;
  }

  toggleGroup(groupName: string): void {
    const expanded = new Set(this.expandedGroups());
    if (expanded.has(groupName)) {
      expanded.delete(groupName);
    } else {
      expanded.add(groupName);
    }
    this.expandedGroups.set(expanded);
  }

  isGroupExpanded(groupName: string): boolean {
    return this.expandedGroups().has(groupName);
  }

  selectGroup(groupName: string, event?: MouseEvent): void {
    if (this.selectedGroup() === groupName) {
      this.selectedGroup.set('');
      this.dropdownPos.set(null);
      this.removeScrollListener();
      return;
    }
    this.selectedGroup.set(groupName);
    if (event?.currentTarget) {
      const btn = event.currentTarget as HTMLElement;
      this.updateDropdownPos(btn);
      this.removeScrollListener();
      this.scrollListener = () => this.updateDropdownPos(btn);
      window.addEventListener('scroll', this.scrollListener, { passive: true, capture: true });
    }
  }

  ngOnDestroy(): void {
    this.removeScrollListener();
  }

  private updateDropdownPos(btn: HTMLElement): void {
    const rect = btn.getBoundingClientRect();
    // Clamp left so the dropdown never overlaps outside the viewport left edge
    const left = Math.max(rect.left, 8);
    this.dropdownPos.set({
      top: rect.bottom + 4,
      left,
      width: Math.max(rect.width, 160),
    });
  }

  private removeScrollListener(): void {
    if (this.scrollListener) {
      window.removeEventListener('scroll', this.scrollListener, { capture: true });
      this.scrollListener = undefined;
    }
  }

  setView(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  private decorateCodeBlocks(): void {
    const root = this.showcase?.nativeElement;
    if (!root) {
      return;
    }

    const blocks = root.querySelectorAll<HTMLElement>('[class*="-styleguide__code"]');
    blocks.forEach((block) => {
      if (block.dataset['copyReady']) {
        return;
      }
      block.dataset['copyReady'] = 'true';
      this.renderer.setStyle(block, 'position', 'relative');

      const button = this.renderer.createElement('button') as HTMLButtonElement;
      this.renderer.setAttribute(button, 'type', 'button');
      this.renderer.addClass(button, 'style-guide__code-copy');
      this.setCopyIcon(button, false);
      this.renderer.listen(button, 'click', () => this.copyBlock(block, button));
      this.renderer.appendChild(block, button);
    });
  }

  private copyBlock(block: HTMLElement, button: HTMLButtonElement): void {
    const code = block.querySelector('code');
    const text = (code ?? block).textContent ?? '';
    if (!text) {
      return;
    }

    void navigator.clipboard
      .writeText(text)
      .then(() => {
        this.setCopyIcon(button, true);
        setTimeout(() => this.setCopyIcon(button, false), 1500);
      })
      .catch(() => undefined);
  }

  private setCopyIcon(button: HTMLButtonElement, copied: boolean): void {
    button.textContent = '';
    const icon = this.renderer.createElement('span') as HTMLElement;
    this.renderer.addClass(icon, 'material-symbols-outlined');
    this.renderer.setAttribute(icon, 'aria-hidden', 'true');
    icon.textContent = copied ? 'check' : 'content_copy';
    this.renderer.appendChild(button, icon);
    button.classList.toggle('is-copied', copied);
  }
  
}
