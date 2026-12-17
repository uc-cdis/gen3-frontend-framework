import type { FilterSet, GQLFilter } from '@gen3/core';
import type { Gen3AppConfigData } from '../../lib/content/types';

export const DEFAULT_COHORT_INDEX = 'case_centric';

export interface GqlIntersection {
  and: ReadonlyArray<GQLFilter>;
}

export interface CohortInfo {
  filter: FilterSet;
  name: string;
  id: string;
  counts: number;
}

export interface CohortComparisonType {
  primary_cohort: CohortInfo;
  comparison_cohort: CohortInfo;
}

export interface CohortComparisonFieldConfig {
  /** field compared between the cohorts */
  field: string;
  label: string;
  /** card shown when the app opens (default true) */
  defaultSelected?: boolean;
  /** continuous field: faceted into ranges and sorted */
  continuous?: boolean;
  /** capitalize the first letter of each value */
  upperFirst?: boolean;
}

export interface CohortComparisonConfig extends Gen3AppConfigData {
  /** index the cohort filters and counts are keyed by */
  index?: string;
  /** prefix of the index (used by the counts panel) */
  indexPrefix?: string;
  /** name of the unit counted, e.g. Case */
  dataTypename?: string;
  fields: ReadonlyArray<CohortComparisonFieldConfig>;
}

export const DEFAULT_COHORT_COMPARISON_FIELDS: ReadonlyArray<CohortComparisonFieldConfig> =
  [
    {
      field: 'demographic.ethnicity',
      label: 'Ethnicity',
      defaultSelected: false,
    },
    { field: 'demographic.gender', label: 'Sex' },
    { field: 'demographic.race', label: 'Race' },
    {
      field: 'demographic.vital_status',
      label: 'Patient Status',
      upperFirst: true,
    },
    {
      field: 'diagnoses.age_at_diagnosis',
      label: 'Age at Diagnosis',
      continuous: true,
    },
  ];
