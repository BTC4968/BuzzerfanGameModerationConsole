import { Component } from '@angular/core';
import { PieChartComponent, ChartConfig } from './pie-chart.component';

@Component({
  selector: 'app-pie-chart-styleguide',
  standalone: true,
  imports: [PieChartComponent],
  templateUrl: './pie-chart.styleguide.component.html',
  styleUrl: './pie-chart.styleguide.component.scss'
})
export class PieChartStyleguideComponent {
  // ============ PIE CHART EXAMPLES ============

  /** Basic pie chart */
  readonly pieBasicConfig: ChartConfig = {
    series: [
      { name: 'Chrome', value: 320 },
      { name: 'Firefox', value: 140 },
      { name: 'Safari', value: 180 },
      { name: 'Edge', value: 110 }
    ]
  };
  readonly pieBasicCode = this.generateCode(this.pieBasicConfig);

  /** Pie chart with custom radius */
  readonly pieCustomRadiusConfig: ChartConfig = {
    series: [
      { name: 'Product A', value: 450 },
      { name: 'Product B', value: 320 },
      { name: 'Product C', value: 230 }
    ],
    options: { outerRadius: 0.7, showPercent: true }
  };
  readonly pieCustomRadiusCode = this.generateCode(this.pieCustomRadiusConfig);

  // ============ DONUT CHART EXAMPLES ============

  /** Basic donut chart */
  readonly donutBasicConfig: ChartConfig = {
    series: [
      { name: 'Desktop', value: 450 },
      { name: 'Mobile', value: 550 },
      { name: 'Tablet', value: 200 }
    ],
    options: { donut: true }
  };
  readonly donutBasicCode = this.generateCode(this.donutBasicConfig);

  /** Donut chart with custom inner radius */
  readonly donutCustomRadiusConfig: ChartConfig = {
    series: [
      { name: 'Completed', value: 620 },
      { name: 'In Progress', value: 380 }
    ],
    options: { donut: true, innerRadius: 0.6, outerRadius: 0.85, showPercent: true, legendInCenter: true }
  };
  readonly donutCustomRadiusCode = this.generateCode(this.donutCustomRadiusConfig);

  /** Generate code example string from config object */
  private generateCode(config: ChartConfig): string {
    const seriesStr = config.series
      .map((s) => `      { name: '${s.name}', value: ${s.value} }`)
      .join(',\n');

    const optionsStr = config.options && Object.keys(config.options).length > 0
      ? `,\n    options: {\n${Object.entries(config.options)
          .map(([key, value]) => `      ${key}: ${JSON.stringify(value)}`)
          .join(',\n')}\n    }`
      : '';

    return `<app-pie-chart 
  [config]="{
    series: [
${seriesStr}
    ]${optionsStr}
  }">
</app-pie-chart>`;
  }
}
