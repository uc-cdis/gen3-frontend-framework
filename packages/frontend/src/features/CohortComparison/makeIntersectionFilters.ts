import type { GQLFilter } from '@gen3/core';

interface IntersectionFilters {
  cohort1: { and: GQLFilter[] };
  cohort2: { and: GQLFilter[] };
}

const makeIntersectionFilters = (
  cohort1Filters?: GQLFilter,
  cohort2Filters?: GQLFilter,
): IntersectionFilters => ({
  cohort1: { and: cohort1Filters ? [cohort1Filters] : [] },
  cohort2: { and: cohort2Filters ? [cohort2Filters] : [] },
});

export default makeIntersectionFilters;
