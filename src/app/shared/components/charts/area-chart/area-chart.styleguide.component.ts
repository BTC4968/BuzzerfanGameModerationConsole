import { Component } from '@angular/core';
import { AreaChartComponent, ChartConfig } from './area-chart.component';

@Component({
  selector: 'app-area-chart-styleguide',
  standalone: true,
  imports: [AreaChartComponent],
  templateUrl: './area-chart.styleguide.component.html',
  styleUrl: './area-chart.styleguide.component.scss'
})
export class AreaChartStyleguideComponent {
  /** Shared demo categories */
  private readonly categories = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];

  // ============ BASIC EXAMPLES ============

  /** Single series smooth area chart */
  readonly singleAreaConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Sales', data: [120, 180, 150, 220, 300] }
    ]
  };
  readonly singleAreaCode = this.generateCode(this.singleAreaConfig);

  /** Single series straight lines */
  readonly straightLineAreaConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Revenue', data: [120, 180, 150, 220, 300] }
    ],
    options: { smooth: false }
  };
  readonly straightLineAreaCode = this.generateCode(this.straightLineAreaConfig);

  // ============ MULTI-SERIES EXAMPLES ============

  /** Two series smooth area */
  readonly multiSeriesAreaConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'Product A', data: [120, 180, 150, 220, 300] },
      { name: 'Product B', data: [150, 160, 180, 200, 250] }
    ]
  };
  readonly multiSeriesAreaCode = this.generateCode(this.multiSeriesAreaConfig);

  /** Three series with low opacity */
  readonly lowOpacityAreaConfig: ChartConfig = {
    categories: this.categories,
    series: [
      { name: 'North', data: [120, 180, 150, 220, 300] },
      { name: 'South', data: [140, 200, 170, 240, 320] },
      { name: 'East', data: [160, 220, 190, 260, 350] }
    ],
    options: { areaOpacity: 0.15 }
  };
  readonly lowOpacityAreaCode = this.generateCode(this.lowOpacityAreaConfig);

  /** Generate code example string from config object */
  private generateCode(config: ChartConfig): string {
    const seriesStr = config.series
      .map((s) => `      { name: '${s.name}', data: ${JSON.stringify(s.data)} }`)
      .join(',\n');

    const optionsStr = config.options && Object.keys(config.options).length > 0
      ? `,\n    options: {\n${Object.entries(config.options)
          .map(([key, value]) => `      ${key}: ${JSON.stringify(value)}`)
          .join(',\n')}\n    }`
      : '';

    return `<app-area-chart 
  [config]="{
    categories: ${JSON.stringify(config.categories)},
    series: [
${seriesStr}
    ]${optionsStr}
  }">
</app-area-chart>`;
  }
}
