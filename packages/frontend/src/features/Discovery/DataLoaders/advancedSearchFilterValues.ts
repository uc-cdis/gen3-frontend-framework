// NOTE: This module is imported by the server-only discovery proxy (lib/Discovery/discoveryMDSProxy.ts).
// Keep it free of runtime imports from the `@gen3/core` barrel (type imports only), since
// the barrel pulls in React hooks which cannot be bundled into a server layer.
import type { JSONObject, JSONValue } from '@gen3/core/server';
import type {
  AdvancedSearchFilters,
  KeyValueSearchFilter,
  SearchKV,
} from '../types';

export const getFilterValuesByKey = (
  key: string,
  studies: JSONObject[],
  filtersField?: string,
  uidField?: string,
) => {
  const invalidResults = [] as string[];
  if (!studies) {
    return invalidResults;
  }

  if (!filtersField) {
    throw new Error(
      'Misconfiguration error: missing required configuration property `discoveryConfig.features.advSearchFilters.field`',
    );
  }

  if (!uidField) {
    throw new Error(
      'Misconfiguration error: missing required configuration property `discoveryConfig.features.advSearchFilters.field`',
    );
  }

  const filterValuesMap: Record<string, JSONValue> = {};
  studies.forEach((study) => {
    const studyFilters: SearchKV[] =
      (study[filtersField] as unknown as SearchKV[]) ?? [];

    if (!studyFilters) {
      // eslint-disable-next-line no-console
      console.warn(
        `Warning: expected to find property '${filtersField}' in study metadata for study ${
          study[uidField] ?? 'unknown'
        }, but could not find it! This study will not be filterable by the advanced search filters.`,
      );
      return invalidResults;
    }
    try {
      studyFilters.forEach((filterValue: SearchKV) => {
        if (filterValue.key === key) {
          filterValuesMap[filterValue.value] = true;
        }
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      // eslint-disable-next-line no-console
      console.error(
        `The above error appeared in study ${study[uidField] ?? 'unknown'}`,
      );
    }
  });
  return Object.keys(filterValuesMap);
};

export const processAdvancedSearchTerms = (
  advSearchFilters: AdvancedSearchFilters,
  data: JSONObject[],
  uidField: string,
): ReadonlyArray<KeyValueSearchFilter> => {
  return advSearchFilters.filters.map((filter) => {
    const { key, keyDisplayName } = filter;
    const values = getFilterValuesByKey(
      key,
      data,
      advSearchFilters.field,
      uidField,
    ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return {
      key,
      keyDisplayName,
      valueDisplayNames: values.reduce(
        (acc, cur) => {
          acc[cur] = cur;
          return acc;
        },
        {} as Record<string, string>,
      ),
    };
  });
};
