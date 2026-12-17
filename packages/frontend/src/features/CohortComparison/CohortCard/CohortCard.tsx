import React from 'react';
import { Switch } from '@mantine/core';
import CohortVennDiagram from '../CohortVennDiagram';
import type {
  CohortComparisonFieldConfig,
  CohortComparisonType,
} from '../types';
import CohortTable from './CohortTable';

interface CohortCardProps {
  readonly selectedCards: Record<string, boolean>;
  readonly setSelectedCards: (cards: Record<string, boolean>) => void;
  readonly counts: number[];
  readonly fields: ReadonlyArray<CohortComparisonFieldConfig>;
  readonly cohorts: CohortComparisonType;
  readonly index: string;
  readonly casesFetching: boolean;
}

const CohortCard = ({
  selectedCards,
  setSelectedCards,
  fields,
  counts,
  cohorts,
  index,
  casesFetching,
}: CohortCardProps) => (
  <div className="flex flex-col gap-y-4">
    <div className="border border-base-lighter p-4">
      <CohortTable
        cohorts={cohorts}
        counts={counts}
        casesFetching={casesFetching}
      />
      <CohortVennDiagram
        cohorts={cohorts}
        index={index}
        isLoading={casesFetching || counts.length === 0}
      />
    </div>

    <div>
      <div className="py-3 pl-2 bg-primary-darkest text-base-max font-bold text-[1rem]">
        Customize Properties Display
      </div>
      <ul className="border border-base-lighter rounded-b px-2">
        {fields.map(({ field, label }) => (
          <li key={field}>
            <Switch
              data-testid={`button-enable-${field}-cohort-comparison`}
              id={`cohort-comparison-${field}`}
              labelPosition="left"
              classNames={{
                root: 'py-1',
                body: 'flex justify-between items-center',
                label:
                  'cursor-pointer text-sm text-black font-content font-medium',
                track: 'cursor-pointer',
              }}
              checked={selectedCards[field]}
              onChange={(e) =>
                setSelectedCards({
                  ...selectedCards,
                  [field]: e.currentTarget.checked,
                })
              }
              label={label}
            />
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default CohortCard;
