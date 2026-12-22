import React, { useState } from 'react';
import { LoadingOverlay } from '@mantine/core';
import { convertFilterSetToGqlFilter } from '@gen3/core';
import { type FacetsByField, useCohortFacetsQuery } from './hooks';
import CohortCard from './CohortCard/CohortCard';
import FacetCard from './FacetCard';
import type {
  CohortComparisonFieldConfig,
  CohortComparisonType,
} from './types';

interface CohortComparisonProps {
  readonly cohorts: CohortComparisonType;
  readonly index: string;
  readonly fields: ReadonlyArray<CohortComparisonFieldConfig>;
}

const CohortComparison = ({
  cohorts,
  index,
  fields,
}: CohortComparisonProps) => {
  // field -> card shown
  const [selectedCards, setSelectedCards] = useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(
        fields.map((f) => [f.field, f.defaultSelected ?? true]),
      ),
  );

  const { data, isFetching, isLoading, isUninitialized } = useCohortFacetsQuery(
    {
      index,
      continuousFacets: fields.filter((f) => f.continuous).map((f) => f.field),
      facetFields: fields.map((f) => f.field),
      primaryCohort: convertFilterSetToGqlFilter(cohorts.primary_cohort.filter),
      comparisonCohort: convertFilterSetToGqlFilter(
        cohorts.comparison_cohort.filter,
      ),
    },
  );

  // Case counts for each cohort. If a cohort has no stored count (0), fall back
  // to the cases reported by the facet data (largest bucket total of any field,
  // as a field's buckets can't cover more cases than the cohort holds).
  const counts = [
    cohorts.primary_cohort.counts,
    cohorts.comparison_cohort.counts,
  ].map(
    (count, idx) =>
      count ||
      Math.max(
        0,
        ...fields.map((f) =>
          (data?.aggregations[idx]?.[f.field]?.buckets ?? []).reduce(
            (sum, b) => sum + b.count,
            0,
          ),
        ),
      ),
  );
  const fetching = isFetching || isLoading || isUninitialized;

  return (
    <div className="mt-6 px-4 mb-16">
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="flex flex-col gap-y-4 lg:col-span-3 order-2 lg:order-1">
          {fields
            .filter((f) => selectedCards[f.field])
            .map((fieldConfig) => (
              <div
                className="relative border border-base-lighter"
                key={fieldConfig.field}
              >
                <LoadingOverlay
                  data-testid="loading-spinner"
                  visible={fetching}
                  zIndex={1}
                />
                <FacetCard
                  data={
                    data?.aggregations.map(
                      (d: FacetsByField) => d[fieldConfig.field],
                    ) ?? []
                  }
                  fieldConfig={fieldConfig}
                  counts={counts}
                  cohorts={cohorts}
                />
              </div>
            ))}
        </div>
        <div className="lg:col-span-2 order-1 lg:order-2">
          <CohortCard
            selectedCards={selectedCards}
            setSelectedCards={setSelectedCards}
            counts={counts}
            cohorts={cohorts}
            fields={fields}
            index={index}
            casesFetching={fetching}
          />
        </div>
      </div>
    </div>
  );
};

export default CohortComparison;
