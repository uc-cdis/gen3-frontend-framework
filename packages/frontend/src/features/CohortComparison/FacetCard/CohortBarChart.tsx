import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import type { CallbackDataParams } from 'echarts/types/dist/shared';
import ReactECharts from '../../../components/charts/echarts/ReactECharts';

export interface CohortBarSeries {
  readonly name: string;
  readonly color: string;
  /** percent of the cohort's cases, one per category */
  readonly percents: ReadonlyArray<number>;
  /** number of cases, one per category */
  readonly counts: ReadonlyArray<number>;
}

interface CohortBarChartProps {
  readonly categories: ReadonlyArray<string>;
  readonly series: ReadonlyArray<CohortBarSeries>;
  readonly yAxisTitle?: string;
}

/**
 * Grouped bar chart comparing the same categories across cohorts.
 */
const CohortBarChart = ({
  categories,
  series,
  yAxisTitle = '% Cases',
}: CohortBarChartProps) => {
  const option = useMemo(
    (): EChartsOption => ({
      grid: { left: 60, right: 20, top: 30, bottom: 60 },
      tooltip: {
        trigger: 'item',
        formatter: (raw: unknown) => {
          const params = raw as CallbackDataParams;
          const count =
            series[params.seriesIndex ?? 0].counts[params.dataIndex];
          return `<b>${params.seriesName}</b><br/>${Math.round(Number(params.value))}% Cases (${count.toLocaleString()})`;
        },
      },
      xAxis: { type: 'category', data: [...categories] },
      yAxis: {
        type: 'value',
        name: yAxisTitle,
        nameLocation: 'middle',
        nameGap: 40,
      },
      series: series.map((s) => ({
        name: s.name,
        type: 'bar',
        data: [...s.percents],
        itemStyle: { color: s.color },
      })),
    }),
    [categories, series, yAxisTitle],
  );

  return <ReactECharts option={option} />;
};

export default CohortBarChart;
