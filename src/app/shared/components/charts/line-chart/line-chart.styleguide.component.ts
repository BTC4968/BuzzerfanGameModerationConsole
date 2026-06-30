import { Component } from '@angular/core';
import { LineChartComponent, ChartConfig } from '../line-chart/line-chart.component';

@Component({
  selector: 'app-line-chart-styleguide',
  standalone: true,
  imports: [LineChartComponent],
  templateUrl: './line-chart.styleguide.component.html',
  styleUrl: './line-chart.styleguide.component.scss'
})
export class LineChartStyleguideComponent {
  /** Shared demo categories */
  private readonly categories = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];

  /** Single series data for basic examples */
  readonly smoothLineConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Series 1', data: [120, 180, 150, 220, 300] }
    ],
    options: { smooth: true, showArea: true }
  };
  readonly smoothLineCode = this.generateCode(this.smoothLineConfig);

  /** Multiple series with straight lines */
  readonly straightLineConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Product A', data: [120, 180, 150, 220, 300] },
      { name: 'Product B', data: [150, 160, 180, 200, 250] }
    ],
    options: { smooth: false, showArea: false }
  };
  readonly straightLineCode = this.generateCode(this.straightLineConfig);

  /** Multiple series with thick lines and symbols */
  readonly thickLineConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Q1 Revenue', data: [120, 180, 150, 220, 300] },
      { name: 'Q2 Revenue', data: [140, 200, 170, 240, 320] },
      { name: 'Q3 Revenue', data: [160, 220, 190, 260, 350] }
    ],
    options: { smooth: true, lineWidth: 4, showSymbol: true }
  };
  readonly thickLineCode = this.generateCode(this.thickLineConfig);

  /** Minimal multi-series without decorations */
  readonly minimalLineConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Metric A', data: [120, 180, 150, 220, 300] },
      { name: 'Metric B', data: [100, 160, 140, 200, 280] }
    ],
    options: {
      smooth: false,
      showArea: false,
      showSymbol: false,
      showTooltip: false,
      lineWidth: 1
    }
  };
  readonly minimalLineCode = this.generateCode(this.minimalLineConfig);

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

    return `<app-line-chart 
  [config]="{
    categories: ${JSON.stringify(config.categories)},
    series: [
${seriesStr}
    ],
    options: {
${optionsStr}
    }
  }">
</app-line-chart>`;
  }
}
