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

/** Series data with name and values */
interface Series {
  /** Name/label for the series (appears in legend) */
  name: string;
  /** Array of numeric values corresponding to x-axis categories */
  data: number[];
  /** Optional custom color for this series */
  color?: string;
}

/** Configuration options for line chart visualization */
interface ChartOptions {
  /** Render smooth curves instead of straight lines (default: true) */
  smooth?: boolean;
  /** Display semi-transparent area fill under the line (default: true) */
  showArea?: boolean;
  /** Show circular symbols at data points (default: true) */
  showSymbol?: boolean;
  /** Enable tooltip on hover (default: true) */
  showTooltip?: boolean;
  /** Line stroke width in pixels (default: 2) */
  lineWidth?: number;
}

/**
 * Configuration object for LineChartComponent
 */
export interface ChartConfig {
  /** Array of x-axis category labels */
  categories: string[];
  /** Array of series data - supports both single and multi-series */
  series: Series[];
  /** Optional visualization settings */
  options?: ChartOptions;
}

/**
 * LineChartComponent - Responsive line chart with theme-aware design tokens.
 * Automatically adapts colors to light/dark mode and respects design system values.
 * 
 * Note: Requires provideEcharts() in parent component's providers array
 */
@Component({
  selector: 'app-line-chart',
  standalone: true,
  imports: [NgxEchartsDirective],
  templateUrl: './line-chart.component.html',
  styleUrls: ['./line-chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LineChartComponent {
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
    const accentColor = getCssVar('--color-accent');
    const gridColor = getCssVar('--color-border');
    const textColor = getCssVar('--color-text');
    const surfaceColor = getCssVar('--color-surface');

    // Helper to get chart color by index from CSS variables
    const getChartColor = (index: number): string => {
      return getCssVar(`--chart-color-${index % 8}`);
    };

    // Generate series configurations with color rotation
    const series = cfg.series.map((s, idx) => ({
      name: s.name,
      type: 'line' as const,
      smooth: opts.smooth ?? true,
      data: s.data,
      lineStyle: { 
        color: s.color || getChartColor(idx), 
        width: opts.lineWidth ?? 2 
      },
      itemStyle: { 
        color: s.color || getChartColor(idx)
      },
      showSymbol: opts.showSymbol ?? true,
      symbolSize: 6,
      areaStyle: opts.showArea !== false ? { 
        color: s.color || getChartColor(idx),
        opacity: 0.15
      } : undefined
    }));

    return {
      tooltip: { 
        trigger: opts.showTooltip !== false ? 'axis' : 'none',
        backgroundColor: surfaceColor,
        borderColor: gridColor,
        textStyle: { color: textColor }
      },
      legend: {
        show: cfg.series.length > 1,
        textStyle: { color: textColor },
        top: 'top',
        borderColor: 'transparent',
        backgroundColor: 'transparent',
      },
      grid: { 
        left: 20, 
        right: 20, 
        top: cfg.series.length > 1 ? 50 : 20, 
        bottom: 20,
        backgroundColor: 'transparent'
      },
      xAxis: {
        type: 'category',
        data: cfg.categories,
        axisLine: { lineStyle: { color: accentColor } },
        axisLabel: { color: textColor }
      },
      yAxis: { 
        type: 'value',
        axisLine: { lineStyle: { color: accentColor } },
        axisLabel: { color: textColor },
        splitLine: { lineStyle: { color: gridColor } }
      },
      series
    } as EChartsCoreOption;
  });
}
