import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  Renderer2,
  Type,
  ViewChild,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '../shared/i18n/translate.pipe';
import { LineChartStyleguideComponent } from '../shared/components/charts/line-chart/line-chart.styleguide.component';
import { AreaChartStyleguideComponent } from '../shared/components/charts/area-chart/area-chart.styleguide.component';
import { BarChartStyleguideComponent } from '../shared/components/charts/bar-chart/bar-chart.styleguide.component';
import { PieChartStyleguideComponent } from '../shared/components/charts/pie-chart/pie-chart.styleguide.component';
import { provideEcharts } from '../shared/components/charts/echarts.provider';

import { LineChartComponent } from '../shared/components/charts/line-chart/line-chart.component';
import { AreaChartComponent } from '../shared/components/charts/area-chart/area-chart.component';
import { BarChartComponent } from '../shared/components/charts/bar-chart/bar-chart.component';
import { PieChartComponent } from '../shared/components/charts/pie-chart/pie-chart.component';

interface ChartItem {
  id: string;
  label: string;
  category: 'line' | 'area' | 'bar' | 'pie';
  codeSnippet: string;
  component: Type<unknown>;
  inputs: Record<string, unknown>;
}

interface CategoryInfo {
  id: string;
  label: string;
  count: number;
}

type ViewMode = 'preview' | 'code';

@Component({
  selector: 'app-chart-catalogue',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  providers: [provideEcharts()],
  templateUrl: './chart-catalogue.html',
  styleUrl: './chart-catalogue.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class ChartCatalogue implements OnDestroy {
  private readonly renderer = inject(Renderer2);

  readonly selectedCategory = signal<string>('line');
  readonly selectedChart = signal<string>('');
  readonly viewMode = signal<ViewMode>('preview');
  readonly expandedCategories = signal<Set<string>>(new Set(['line']));
  readonly isMobileView = signal<boolean>(false);
  readonly dropdownPos = signal<{ top: number; left: number; width: number } | null>(null);
  readonly isCopying = signal(false);
  readonly isAccordionOpen = signal(false);

  @ViewChild('showcase') private readonly showcase?: ElementRef<HTMLElement>;

  private scrollListener?: () => void;

  private readonly lineChartStyleguide = new LineChartStyleguideComponent();
  private readonly areaChartStyleguide = new AreaChartStyleguideComponent();
  private readonly barChartStyleguide = new BarChartStyleguideComponent();
  private readonly pieChartStyleguide = new PieChartStyleguideComponent();

  constructor() {
    effect(() => {
      this.viewMode();
      this.selectedChart();
      setTimeout(() => this.decorateCodeBlocks(), 0);
    });
  }
  toggleAccordion() {
    this.isAccordionOpen.update((v) => !v);
  }

  // All charts data
  readonly charts: ChartItem[] = [
    // Line Charts
    {
      id: 'smooth-line',
      label: 'Smooth Line Chart',
      category: 'line',
      codeSnippet: this.lineChartStyleguide.smoothLineCode,
      component: LineChartComponent,
      inputs: { config: this.lineChartStyleguide.smoothLineConfig },
    },
    {
      id: 'straight-line',
      label: 'Straight Line Chart',
      category: 'line',
      codeSnippet: this.lineChartStyleguide.straightLineCode,
      component: LineChartComponent,
      inputs: { config: this.lineChartStyleguide.straightLineConfig },
    },
    {
      id: 'thick-line',
      label: 'Thick Line Chart',
      category: 'line',
      codeSnippet: this.lineChartStyleguide.thickLineCode,
      component: LineChartComponent,
      inputs: { config: this.lineChartStyleguide.thickLineConfig },
    },
    {
      id: 'minimal-line',
      label: 'Minimal Line Chart',
      category: 'line',
      codeSnippet: this.lineChartStyleguide.minimalLineCode,
      component: LineChartComponent,
      inputs: { config: this.lineChartStyleguide.minimalLineConfig },
    },
    // Area Charts
    {
      id: 'single-area',
      label: 'Single Area Chart',
      category: 'area',
      codeSnippet: this.areaChartStyleguide.singleAreaCode,
      component: AreaChartComponent,
      inputs: { config: this.areaChartStyleguide.singleAreaConfig },
    },
    {
      id: 'straight-area',
      label: 'Straight Area Chart',
      category: 'area',
      codeSnippet: this.areaChartStyleguide.straightLineAreaCode,
      component: AreaChartComponent,
      inputs: { config: this.areaChartStyleguide.straightLineAreaConfig },
    },
    {
      id: 'multi-area',
      label: 'Multi-Series Area Chart',
      category: 'area',
      codeSnippet: this.areaChartStyleguide.multiSeriesAreaCode,
      component: AreaChartComponent,
      inputs: { config: this.areaChartStyleguide.multiSeriesAreaConfig },
    },
    {
      id: 'low-opacity-area',
      label: 'Low Opacity Area Chart',
      category: 'area',
      codeSnippet: this.areaChartStyleguide.lowOpacityAreaCode,
      component: AreaChartComponent,
      inputs: { config: this.areaChartStyleguide.lowOpacityAreaConfig },
    },
    // Bar Charts
    {
      id: 'single-bar',
      label: 'Single Series Bar',
      category: 'bar',
      codeSnippet: this.barChartStyleguide.singleSeriesCode,
      component: BarChartComponent,
      inputs: { config: this.barChartStyleguide.singleSeriesConfig },
    },
    {
      id: 'bar-with-labels',
      label: 'Bar Chart with Labels',
      category: 'bar',
      codeSnippet: this.barChartStyleguide.singleSeriesWithLabelsCode,
      component: BarChartComponent,
      inputs: { config: this.barChartStyleguide.singleSeriesWithLabelsConfig },
    },
    {
      id: 'grouped-bars',
      label: 'Grouped Bar Chart',
      category: 'bar',
      codeSnippet: this.barChartStyleguide.groupedBarsCode,
      component: BarChartComponent,
      inputs: { config: this.barChartStyleguide.groupedBarsConfig },
    },
    {
      id: 'stacked-bars',
      label: 'Stacked Bar Chart',
      category: 'bar',
      codeSnippet: this.barChartStyleguide.stackedBarsCode,
      component: BarChartComponent,
      inputs: { config: this.barChartStyleguide.stackedBarsConfig },
    },
    {
      id: 'stacked-bars-labels',
      label: 'Stacked Bars with Labels',
      category: 'bar',
      codeSnippet: this.barChartStyleguide.stackedBarsWithLabelsCode,
      component: BarChartComponent,
      inputs: { config: this.barChartStyleguide.stackedBarsWithLabelsConfig },
    },
    // Pie Charts
    {
      id: 'pie-basic',
      label: 'Basic Pie Chart',
      category: 'pie',
      codeSnippet: this.pieChartStyleguide.pieBasicCode,
      component: PieChartComponent,
      inputs: { config: this.pieChartStyleguide.pieBasicConfig },
    },
    {
      id: 'pie-custom-radius',
      label: 'Pie with Custom Radius',
      category: 'pie',
      codeSnippet: this.pieChartStyleguide.pieCustomRadiusCode,
      component: PieChartComponent,
      inputs: { config: this.pieChartStyleguide.pieCustomRadiusConfig },
    },
    {
      id: 'donut-basic',
      label: 'Basic Donut Chart',
      category: 'pie',
      codeSnippet: this.pieChartStyleguide.donutBasicCode,
      component: PieChartComponent,
      inputs: { config: this.pieChartStyleguide.donutBasicConfig },
    },
    {
      id: 'donut-custom-radius',
      label: 'Donut with Custom Radius',
      category: 'pie',
      codeSnippet: this.pieChartStyleguide.donutCustomRadiusCode,
      component: PieChartComponent,
      inputs: { config: this.pieChartStyleguide.donutCustomRadiusConfig },
    },
  ];

  readonly categories: CategoryInfo[] = [
    {
      id: 'line',
      label: 'Line Charts',
      count: this.charts.filter((c) => c.category === 'line').length,
    },
    {
      id: 'area',
      label: 'Area Charts',
      count: this.charts.filter((c) => c.category === 'area').length,
    },
    {
      id: 'bar',
      label: 'Bar Charts',
      count: this.charts.filter((c) => c.category === 'bar').length,
    },
    {
      id: 'pie',
      label: 'Pie & Donut',
      count: this.charts.filter((c) => c.category === 'pie').length,
    },
  ];

  // Computed: Filtered charts based on selected category
  readonly filteredCharts = computed(() => {
    const category = this.selectedCategory();
    return this.charts.filter((chart) => chart.category === category);
  });

  // Computed: Selected chart label
  readonly selectedChartLabel = computed(() => {
    const chart = this.charts.find((c) => c.id === this.selectedChart());
    return chart?.label ?? '';
  });

  // Computed: Total chart count
  readonly totalCharts = computed(() => this.charts.length);

  // Computed: Category counts for display
  readonly categoryCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const cat of this.categories) {
      counts[cat.id] = cat.count;
    }
    return counts;
  });

  // Computed: Current category label
  readonly currentCategoryLabel = computed(() => {
    const category = this.categories.find((c) => c.id === this.selectedCategory());
    return category?.label ?? 'Charts';
  });

  // Select category
  selectCategory(id: string): void {
    this.selectedCategory.set(id);
    const charts = this.filteredCharts();
    if (charts.length > 0) {
      this.selectedChart.set(charts[0].id);
    } else {
      this.selectedChart.set('');
    }
    this.viewMode.set('preview');
    this.dropdownPos.set(null);
    this.removeScrollListener();
  }

  // Select specific chart
  selectChart(id: string): void {
    this.selectedChart.set(id);
    this.viewMode.set('preview');
  }

  // Check if chart is selected
  isChartSelected(id: string): boolean {
    return this.selectedChart() === id;
  }

  // Toggle category expansion (for mobile)
  toggleCategory(categoryId: string): void {
    const expanded = new Set(this.expandedCategories());
    if (expanded.has(categoryId)) {
      expanded.delete(categoryId);
    } else {
      expanded.add(categoryId);
    }
    this.expandedCategories.set(expanded);
  }

  // Check if category is expanded
  isCategoryExpanded(categoryId: string): boolean {
    return this.expandedCategories().has(categoryId);
  }

  // Toggle view mode
  setView(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  // Check if view mode is active
  isViewMode(mode: ViewMode): boolean {
    return this.viewMode() === mode;
  }

  // Category dropdown positioning (for mobile)
  selectCategoryDropdown(categoryId: string, event?: MouseEvent): void {
    if (this.selectedCategory() === categoryId) {
      this.selectedCategory.set('line');
      this.dropdownPos.set(null);
      this.removeScrollListener();
      return;
    }
    this.selectedCategory.set(categoryId);
    if (event?.currentTarget) {
      const btn = event.currentTarget as HTMLElement;
      this.updateDropdownPos(btn);
      this.removeScrollListener();
      this.scrollListener = () => this.updateDropdownPos(btn);
      window.addEventListener('scroll', this.scrollListener, { passive: true, capture: true });
    }
  }

  // Cleanup
  ngOnDestroy(): void {
    this.removeScrollListener();
  }

  // Update dropdown position
  private updateDropdownPos(btn: HTMLElement): void {
    const rect = btn.getBoundingClientRect();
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

  private decorateCodeBlocks(): void {
    const root = this.showcase?.nativeElement;
    if (!root) {
      return;
    }

    const blocks = root.querySelectorAll<HTMLElement>('.chart-catalogue__code-block');
    blocks.forEach((block) => {
      if (block.dataset['copyReady']) {
        return;
      }
      block.dataset['copyReady'] = 'true';
      this.renderer.setStyle(block, 'position', 'relative');

      const button = this.renderer.createElement('button') as HTMLButtonElement;
      this.renderer.setAttribute(button, 'type', 'button');
      this.renderer.addClass(button, 'chart-catalogue__code-copy');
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

    this.isCopying.set(true);

    void navigator.clipboard
      .writeText(text)
      .then(() => {
        this.setCopyIcon(button, true);
        setTimeout(() => {
          this.setCopyIcon(button, false);
          this.isCopying.set(false);
        }, 1500);
      })
      .catch(() => {
        this.isCopying.set(false);
      });
  }

  // Set copy icon state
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
