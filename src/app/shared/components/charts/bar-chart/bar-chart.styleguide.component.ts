import { Component } from '@angular/core';
import { BarChartComponent, ChartConfig } from './bar-chart.component';

@Component({
  selector: 'app-bar-chart-styleguide',
  standalone: true,
  imports: [BarChartComponent],
  templateUrl: './bar-chart.styleguide.component.html',
  styleUrl: './bar-chart.styleguide.component.scss'
})
export class BarChartStyleguideComponent {
  /** Shared demo categories */
  private readonly categories = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];

  // ============ BASIC EXAMPLES ============

  /** Single series basic bar chart */
  readonly singleSeriesConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Sales', data: [120, 180, 150, 220, 300] }
    ]
  };
  readonly singleSeriesCode = this.generateCode(this.singleSeriesConfig);

  /** Single series with value labels */
  readonly singleSeriesWithLabelsConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Revenue', data: [1200, 1800, 1500, 2200, 3000] }
    ],
    options: { showLabel: true }
  };
  readonly singleSeriesWithLabelsCode = this.generateCode(this.singleSeriesWithLabelsConfig);

  // ============ GROUPED BARS ============

  /** Two series - grouped bars */
  readonly groupedBarsConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Product A', data: [120, 180, 150, 220, 300] },
      { name: 'Product B', data: [150, 160, 180, 200, 250] }
    ],
    options: { mode: 'group' }
  };
  readonly groupedBarsCode = this.generateCode(this.groupedBarsConfig);

  // ============ STACKED BARS ============

  /** Two series - stacked bars */
  readonly stackedBarsConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Direct Sales', data: [120, 180, 150, 220, 300] },
      { name: 'Affiliate', data: [150, 160, 180, 200, 250] }
    ],
    options: { mode: 'stack' }
  };
  readonly stackedBarsCode = this.generateCode(this.stackedBarsConfig);

  /** Three series - stacked bars with labels */
  readonly stackedBarsWithLabelsConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Basic Plan', data: [120, 180, 150, 220, 300] },
      { name: 'Pro Plan', data: [140, 200, 170, 240, 320] },
      { name: 'Enterprise', data: [160, 220, 190, 260, 350] }
    ],
    options: { mode: 'stack', showLabel: true }
  };
  readonly stackedBarsWithLabelsCode = this.generateCode(this.stackedBarsWithLabelsConfig);

  /** Generate code example string from config object */
  private generateCode(config: ChartConfig): string {
    const seriesStr = config.series
      .map((s) => `      { name: '${s.name}', data: ${JSON.stringify(s.data)} }`)
      .join(',\n');

    const optionsStr = config.options
      ? Object.entries(config.options)
          .map(([key, value]) => `      ${key}: ${JSON.stringify(value)}`)
          .join(',\n')
      : '';

    return `<app-bar-chart 
  [config]="{
    categories: ${JSON.stringify(config.categories)},
    series: [
${seriesStr}
    ],
    options: {
${optionsStr}
    }
  }">
</app-bar-chart>`;
  }
}
