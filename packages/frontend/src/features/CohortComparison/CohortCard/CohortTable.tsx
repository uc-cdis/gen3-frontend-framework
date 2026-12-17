import React from 'react';
import type { CohortComparisonType } from '../types';
import { useCohortColors } from '../useCohortColors';

interface CohortTableProps {
  readonly cohorts: CohortComparisonType;
  readonly counts: number[];
  readonly casesFetching: boolean;
}

const headerClass =
  'px-4 py-2 text-left font-bold text-primary-dark border-b border-base-lighter';
const cellClass = 'px-4 py-2 border-b border-base-lighter';

const CohortTable = ({ cohorts, counts, casesFetching }: CohortTableProps) => {
  const [colorA, colorB] = useCohortColors();
  const formatCount = (index: number) =>
    casesFetching || counts.length === 0
      ? '...'
      : (counts[index] ?? 0).toLocaleString();

  const rows = [
    {
      cohort: cohorts.primary_cohort,
      color: colorA,
      className: 'bg-base-lightest',
    },
    {
      cohort: cohorts.comparison_cohort,
      color: colorB,
      className: 'bg-base-max',
    },
  ];

  return (
    <table className="w-full border border-base-lighter">
      <thead>
        <tr className="bg-base-max">
          <th className={headerClass}>Cohort</th>
          <th className={`${headerClass} text-right`}># Cases</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ cohort, color, className }, idx) => (
          <tr
            key={cohort.id}
            className={className}
            data-testid={`text-${idx === 0 ? 'first' : 'second'}-cohort-cohort-comparison`}
          >
            <td
              className={`${cellClass} font-bold`}
              style={{ color }}
              data-testid="text-cohort-name-cohort-comparison"
            >
              {cohort.name}
            </td>
            <td
              className={`${cellClass} text-right text-base-contrast`}
              data-testid="text-cohort-case-count-cohort-comparison"
            >
              {formatCount(idx)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default CohortTable;
