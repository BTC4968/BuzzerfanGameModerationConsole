import * as echarts from 'echarts/core';
import { LineChart, BarChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { provideEchartsCore } from 'ngx-echarts';

// Register all chart components here
// Add new chart types here as you add support for bar, pie, etc.
echarts.use([
  LineChart,
  BarChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CanvasRenderer,
]);

/**
 * Provider to configure ECharts with all available chart types.
 * Use this in components or pages that display charts.
 * Import this function and add it to the providers array.
 */
export function provideEcharts() {
  return provideEchartsCore({ echarts });
}
