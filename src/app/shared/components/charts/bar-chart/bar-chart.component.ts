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

/** Configuration options for bar chart visualization */
interface ChartOptions {
  /** Bar display mode: 'group' for side-by-side, 'stack' for stacked (default: 'group') */
  mode?: 'group' | 'stack';
  /** Width of bars as percentage (default: 0.6, range 0-1) */
  barWidth?: number;
  /** Minimum bar height in pixels (default: 0) */
  barMinHeight?: number;
  /** Show value labels on top of bars (default: false) */
  showLabel?: boolean;
  /** Enable tooltip on hover (default: true) */
  showTooltip?: boolean;
  /** Padding between bar groups (default: 0.3, range 0-1) */
  categoryGap?: string | number;
}

/**
 * Configuration object for BarChartComponent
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
 * BarChartComponent - Responsive vertical bar chart with grouped and stacked variants.
 * Automatically adapts colors to light/dark mode and respects design system values.
 * 
 * Features:
 * - Grouped bars (default): Multiple series displayed side-by-side
 * - Stacked bars: Multiple series stacked on top of each other
 * - Theme-aware colors using CSS design tokens
 * - Responsive sizing and spacing
 * 
 * Note: Requires provideEcharts() in parent component's providers array
 */
@Component({
  selector: 'app-bar-chart',
  standalone: true,
  imports: [NgxEchartsDirective],
  templateUrl: './bar-chart.component.html',
  styleUrls: ['./bar-chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BarChartComponent {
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

    // Determine bar display mode (group or stack)
    const mode = opts.mode ?? 'group';

    // Generate series configurations with color rotation
    const series = cfg.series.map((s, idx) => ({
      name: s.name,
      type: 'bar' as const,
      data: s.data,
      itemStyle: {
        color: s.color || getChartColor(idx),
        borderRadius: [4, 4, 0, 0] // Rounded top corners
      },
      label: opts.showLabel ? {
        show: true,
        position: 'top',
        color: textColor,
        fontSize: 12,
        distance: 4
      } : undefined,
      stack: mode === 'stack' ? 'total' : undefined
    }));

    return {
      tooltip: { 
        trigger: opts.showTooltip !== false ? 'axis' : 'none',
        backgroundColor: surfaceColor,
        borderColor: gridColor,
        textStyle: { color: textColor },
        axisPointer: {
          type: 'shadow'
        }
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
        backgroundColor: 'transparent',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: cfg.categories,
        axisLine: { lineStyle: { color: accentColor } },
        axisLabel: { color: textColor },
        axisTick: { lineStyle: { color: gridColor } }
      },
      yAxis: { 
        type: 'value',
        axisLine: { lineStyle: { color: accentColor } },
        axisLabel: { color: textColor },
        splitLine: { lineStyle: { color: gridColor } },
        minInterval: 0
      },
      barWidth: `${((opts.barWidth ?? 0.6) * 100).toFixed(0)}%`,
      barMinHeight: opts.barMinHeight ?? 0,
      series
    } as EChartsCoreOption;
  });
}

export type { Series, ChartOptions };
