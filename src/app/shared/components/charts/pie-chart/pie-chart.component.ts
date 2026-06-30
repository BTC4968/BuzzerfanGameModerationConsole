import {
  Component,
  ChangeDetectionStrategy,
  input,
  computed,
  inject,
  ElementRef,
  PLATFORM_ID
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NgxEchartsDirective } from 'ngx-echarts';
import type { EChartsCoreOption } from 'echarts/core';
import { ThemeService } from '../../../../shell/theme/theme.service';

/** Series data item with name and value */
interface SeriesItem {
  /** Name/label for the item (appears in legend and tooltip) */
  name: string;
  /** Numeric value for this item */
  value: number;
  /** Optional custom color for this item */
  color?: string;
}

/** Configuration options for pie/donut chart visualization */
interface ChartOptions {
  /** Enable donut mode (hole in center), false for pie (default: false) */
  donut?: boolean;
  /** Inner radius percentage when in donut mode (0-1, default: 0.4) */
  innerRadius?: number;
  /** Outer radius percentage (0-1, default: 0.8) */
  outerRadius?: number;
  /** Show value labels on slices (default: true) */
  showLabel?: boolean;
  /** Enable tooltip on hover (default: true) */
  showTooltip?: boolean;
  /** Show percentage instead of value in labels (default: false) */
  showPercent?: boolean;
  /** Padding around the chart (default: 20) */
  padding?: number;
  /** Place legend in the inner circle (only for donut mode, default: false) */
  legendInCenter?: boolean;
  /** Line height for multi-line labels (default: 1.5) */
  labelLineHeight?: number;
}

/**
 * Configuration object for PieChartComponent
 */
export interface ChartConfig {
  /** Array of data items for the pie/donut */
  series: SeriesItem[];
  /** Optional visualization settings */
  options?: ChartOptions;
}

/**
 * PieChartComponent - Responsive pie/donut chart with theme-aware design tokens.
 * Automatically adapts colors to light/dark mode and respects design system values.
 * 
 * Features:
 * - Pie chart (default): Full circular chart
 * - Donut chart: Pie with hollow center
 * - Theme-aware colors using CSS design tokens
 * - Responsive sizing
 * - Customizable labels and tooltips
 * 
 * Note: Requires provideEcharts() in parent component's providers array
 */
@Component({
  selector: 'app-pie-chart',
  standalone: true,
  imports: [NgxEchartsDirective],
  templateUrl: './pie-chart.component.html',
  styleUrls: ['./pie-chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PieChartComponent {
  /** Reference to component host element for reading design tokens */
  private readonly el = inject(ElementRef);

  /** Inject ThemeService to trigger re-computation on theme changes */
  private readonly theme = inject(ThemeService);

  /** Platform ID to check if running in browser */
  private readonly platformId = inject(PLATFORM_ID);

  /** Chart configuration (data and options) */
  readonly config = input.required<ChartConfig>();

  /** Computed chart options that react to config and theme changes */
  readonly chartOption = computed(() => {
    // Access theme signal to trigger re-computation on theme changes
    this.theme.isDark();

    const cfg = this.config();
    const opts = cfg.options ?? {};

    // Guard: return empty config for SSR
    if (!isPlatformBrowser(this.platformId)) {
      return {} as EChartsCoreOption;
    }

    const styles = getComputedStyle(this.el.nativeElement);

    // Helper function to read and sanitize CSS variable values
    const getCssVar = (varName: string): string => {
      return (styles.getPropertyValue(varName) || '#888').trim();
    };

    // Read color tokens from design system
    const textColor = getCssVar('--color-text');
    const surfaceColor = getCssVar('--color-surface');
    const shadowColor = getCssVar('--color-border');

    // Helper to get chart color by index from CSS variables
    const getChartColor = (index: number): string => {
      return getCssVar(`--chart-color-${index % 8}`);
    };

    // Determine if donut mode is enabled
    const isDonut = opts.donut ?? false;
    const innerRadius = isDonut ? opts.innerRadius ?? 0.4 : 0;
    const outerRadius = opts.outerRadius ?? 0.8;
    const legendInCenter = isDonut && opts.legendInCenter;

    // Build pie data with colors
    const data = cfg.series.map((item, idx) => ({
      name: item.name,
      value: item.value,
      itemStyle: {
        color: item.color || getChartColor(idx)
      }
    }));

    // Format label callback based on options
    const labelFormatter = (params: { name: string; percent: number; value: number }) => {
      if (opts.showPercent) {
        return `${params.name}\n${params.percent}%`;
      }
      return `${params.name}\n${params.value}`;
    };

    // Determine legend positioning
    const legendConfig = legendInCenter
      ? {
        show: true,
        textStyle: { color: textColor },
        type: 'scroll',
        orient: 'vertical',
        left: 'center',
        top: 'center',
        borderColor: 'transparent',
        backgroundColor: 'transparent',
      }
      : {
        show: true,
        textStyle: { color: textColor },
        bottom: 10,
        left: 'center',
        borderColor: 'transparent',
        backgroundColor: 'transparent',
      };

    return {
      tooltip: {
        trigger: opts.showTooltip !== false ? 'item' : 'none',
        backgroundColor: surfaceColor,
        textStyle: { color: textColor },
        formatter: '{b}: {c} ({d}%)'
      },
      legend: legendConfig,
      series: [
        {
          name: '',
          type: 'pie',
          radius: [
            `${(innerRadius * 100).toFixed(0)}%`,
            `${(outerRadius * 100).toFixed(0)}%`
          ],
          center: legendInCenter ? ['50%', '50%'] : ['50%', '45%'],
          data,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: shadowColor
            }
          },
          label: opts.showLabel !== false ? {
            show: true,
            position: 'inside',
            color: textColor,
            fontSize: 12,
            lineHeight: 15,
            formatter: labelFormatter
          } : undefined
        }
      ]
    } as EChartsCoreOption;
  });
}

export type { SeriesItem, ChartOptions };
