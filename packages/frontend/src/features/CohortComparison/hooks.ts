import type { GQLFilter, HistogramDataArray } from '@gen3/core';
import comparisonResults from './data/comparisonResults.json';
import intersectionResults from './data/intersectionResults.json';

/**
 * Stubbed query hooks mirroring the RTK Query hook result shape and returning
 * static data. Cohort Comparison needs a separate API; replace these with
 * `injectEndpoints` based hooks once it is available.
 */

interface StubQueryResult<T> {
  data: T | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isUninitialized: boolean;
  isSuccess: boolean;
  isError: boolean;
}

const stubResult = <T>(data: T): StubQueryResult<T> => ({
  data,
  isLoading: false,
  isFetching: false,
  isUninitialized: false,
  isSuccess: true,
  isError: false,
});

/** facets keyed by field, one entry per cohort (primary, comparison) */
export type FacetsByField = Record<string, { buckets: HistogramDataArray }>;

export interface CohortFacetsData {
  aggregations: FacetsByField[];
}

export interface CohortFacetsRequest {
  facetFields: string[];
  continuousFacets: string[];
  primaryCohort: GQLFilter;
  comparisonCohort: GQLFilter;
  index: string;
}

export interface VennDiagramRequest {
  set1Filters: GQLFilter;
  set2Filters: GQLFilter;
  index: string;
}

export interface CohortVennDiagramData {
  readonly set1?: number;
  readonly set2?: number;
  readonly intersection?: number;
}

export const useCohortFacetsQuery = (
  _request: CohortFacetsRequest,
): StubQueryResult<CohortFacetsData> =>
  stubResult({
    aggregations: [
      comparisonResults.cohort1.facets,
      comparisonResults.cohort2.facets,
    ],
  } as unknown as CohortFacetsData);

export const useVennDiagramQuery = (
  _request: VennDiagramRequest,
): StubQueryResult<CohortVennDiagramData> =>
  stubResult({
    set1: intersectionResults.cohort1,
    set2: intersectionResults.cohort2,
    intersection: intersectionResults.intersection,
  });
