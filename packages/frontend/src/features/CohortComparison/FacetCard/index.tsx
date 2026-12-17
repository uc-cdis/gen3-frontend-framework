import React, { useMemo } from 'react';
import { Paper } from '@mantine/core';
import saveAs from 'file-saver';
import type { HistogramDataArray } from '@gen3/core';
import { calculatePercentageAsNumber } from '@gen3/core';
import FunctionButton from '../../../components/FunctionButton';
import {
  type CohortComparisonFieldConfig,
  type CohortComparisonType,
} from '../types';
import { useCohortColors } from '../useCohortColors';
import CohortBarChart from './CohortBarChart';
import { formatBucket, formatLabel } from './utils';

interface FacetCardProps {
  readonly data: { buckets: HistogramDataArray }[];
  readonly fieldConfig: CohortComparisonFieldConfig;
  readonly counts: number[];
  readonly cohorts: CohortComparisonType;
}

const percent = (count: number, total: number) =>
  total > 0 ? (count / total) * 100 : 0;

const FacetCard = ({ data, fieldConfig, counts, cohorts }: FacetCardProps) => {
  const cohortColors = useCohortColors();
  const { field, label: fieldLabel, continuous, upperFirst } = fieldConfig;

  // one row per unique bucket, with a count for each cohort
  const { values, countsByCohort } = useMemo(() => {
    const perCohort = data.map(
      (cohort) =>
        new Map(cohort.buckets.map((b) => [formatBucket(b.key), b.count])),
    );
    const unique = Array.from(new Set(perCohort.flatMap((m) => [...m.keys()])));
    if (continuous) unique.sort();
    return {
      values: unique,
      countsByCohort: perCohort.map((m) => unique.map((v) => m.get(v) ?? 0)),
    };
  }, [data, continuous]);

  const series = countsByCohort.map((cohortCounts, idx) => ({
    name: Object.values(cohorts)[idx].name,
    color: cohortColors[idx],
    percents: cohortCounts.map((c) => percent(c, counts[idx])),
    counts: cohortCounts,
  }));

  const downloadTSVFile = () => {
    const header = [
      fieldLabel,
      '# Cases S1',
      '% Cases S1',
      '# Cases S2',
      '% Cases S2',
    ];
    const body = values.map((value, i) =>
      [
        value,
        ...countsByCohort.flatMap((c, idx) => [
          c[i],
          calculatePercentageAsNumber(c[i], counts[idx]),
        ]),
      ].join('\t'),
    );
    saveAs(
      new Blob([[header.join('\t'), ...body].join('\n')], {
        type: 'text/tsv',
      }),
      `${fieldLabel}-comparison.tsv`,
    );
  };

  return (
    <Paper
      data-testid={`card-${fieldLabel}-cohort-comparison`}
      p="md"
      shadow="xs"
    >
      <div className="flex flex-col">
        <h2 className="font-heading text-lg font-semibold">{fieldLabel}</h2>
        <div className="h-[400px]">
          <CohortBarChart
            categories={values.map((v) => formatLabel(v, upperFirst))}
            series={series}
          />
        </div>
        <div className="mb-3 self-end">
          <FunctionButton
            data-testid="button-tsv-cohort-comparison"
            onClick={downloadTSVFile}
            aria-label="Download TSV File"
          >
            TSV
          </FunctionButton>
        </div>
        <table
          data-testid="table-analysis-cohort-comparison"
          className="bg-base-max w-full text-left text-base-contrast-max border-base-light border"
        >
          <thead>
            <tr className="bg-base-max border-b-base-light border-b-2 font-heading font-bold">
              <th className="pl-2">{fieldLabel}</th>
              <th>
                # Cases S<sub>1</sub>
              </th>
              <th>
                % Cases S<sub>1</sub>
              </th>
              <th>
                # Cases S<sub>2</sub>
              </th>
              <th>
                % Cases S<sub>2</sub>
              </th>
            </tr>
          </thead>
          <tbody className="font-content text-sm font-semibold">
            {values.map((value, idx) => (
              <tr
                className={idx % 2 ? undefined : 'bg-base-lightest'}
                key={`${field}_${value}`}
              >
                <td data-testid={`text-analysis-${value}`} className="pl-2">
                  {formatLabel(value, upperFirst)}
                </td>
                {countsByCohort.map((c, cohortIdx) => (
                  <React.Fragment key={cohortIdx}>
                    <td>{c[idx].toLocaleString()}</td>
                    <td>{percent(c[idx], counts[cohortIdx]).toFixed(2)} %</td>
                  </React.Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Paper>
  );
};

export default FacetCard;
