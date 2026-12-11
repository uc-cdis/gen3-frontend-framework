import { useMemo } from 'react';
import type { JSONObject } from '@gen3/core';
import type {
  DiscoveryItemDataHook,
  DiscoveryItemDataHookResponse,
} from '../types';
import { useAuthzMappings } from './useAuthzMappings';
import { prepareStudies } from './prepareStudies';

export interface ItemQueryResult {
  data?: JSONObject;
  error?: unknown;
  isFetching: boolean;
  isLoading: boolean;
  isUninitialized: boolean;
  isSuccess: boolean;
  isError: boolean;
}

export type ItemQueryHook = (
  arg: string,
  options: { skip: boolean },
) => ItemQueryResult;

const DEFAULT_STUDY_FIELD = 'gen3_discovery';

/**
 * MDS by-id responses wrap the study in `record[studyField]`; if that is not
 * present the record itself is treated as the study.
 */
export const extractStudy = (
  record: JSONObject | undefined,
  studyField: string,
): JSONObject | undefined => {
  if (!record) return undefined;
  const study = record[studyField];
  return study && typeof study === 'object' && !Array.isArray(study)
    ? (study as JSONObject)
    : record;
};

/**
 * Wraps an RTK Query "by id" hook as an unprocessed item hook: the query is
 * skipped while no guid is provided and the study is extracted from the record.
 * Use withItemProcessing to make it a complete DiscoveryItemDataHook.
 */
export const createRawItemLoader =
  (useQuery: ItemQueryHook): DiscoveryItemDataHook =>
  ({ guid, discoveryConfig }): DiscoveryItemDataHookResponse => {
    const {
      data,
      error,
      isFetching,
      isLoading,
      isUninitialized,
      isSuccess,
      isError,
    } = useQuery(guid ?? '', { skip: !guid });
    const studyField = discoveryConfig?.studyField ?? DEFAULT_STUDY_FIELD;
    const study = useMemo(
      () => extractStudy(data, studyField),
      [data, studyField],
    );
    return {
      data: study,
      error,
      isFetching,
      isLoading,
      isUninitialized,
      isSuccess,
      isError,
    };
  };

/**
 * Applies the same per-study processing as the list loaders (commons tag,
 * access level) to a raw item hook. Waits for the mesh authz mapping when needed.
 */
export const withItemProcessing =
  (useRawItem: DiscoveryItemDataHook): DiscoveryItemDataHook =>
  (props) => {
    const raw = useRawItem(props);
    const { discoveryConfig } = props;
    const authz = useAuthzMappings(discoveryConfig);
    const { authMapping, meshAuthzMapping, isResolved } = authz;
    const rawData = raw.data;

    const data = useMemo(
      () =>
        rawData && isResolved
          ? prepareStudies([rawData], {
              discoveryConfig,
              authMapping,
              meshAuthzMapping,
            })[0]
          : undefined,
      [rawData, isResolved, discoveryConfig, authMapping, meshAuthzMapping],
    );

    return {
      ...raw,
      data,
      isFetching: raw.isFetching || authz.isFetching,
      isLoading: raw.isLoading || authz.isPending,
      isSuccess: raw.isSuccess && isResolved,
      isError: raw.isError || authz.isError,
    };
  };
