import { useState } from 'react';
import type { GetDataProps, GetDataResponse } from '../types';
import {
  type IndexedMetadataFilters,
  type JSONObject,
  useGetIndexAggMDSQuery,
} from '@gen3/core';
import type {
  DiscoveryDataLoaderProps,
  DiscoveryIndexConfig,
} from '../../types';
import { isArrayOfString } from '../../../../utils/isType';
import { useLoadAllData } from '../MDSAllLocal/DataLoader';
import { useDeepCompareEffect } from 'use-deep-compare';
import { useStudiesWithIds } from '../useStudiesWithIds';
import { useAuthzMappings } from '../useAuthzMappings';
import { prepareStudies } from '../prepareStudies';

const extractIndexArrayFromConfig = (
  config?: DiscoveryIndexConfig,
): Array<string> => {
  if (!config) {
    // throw an error or return default value
    return [];
  }
  const dataFetchArgs = config.features?.dataLoader?.dataFetchArgs;

  if (!dataFetchArgs?.indexKeys) return [];

  if (isArrayOfString(dataFetchArgs.indexKeys)) {
    return dataFetchArgs.indexKeys;
  }

  return [];
};

const extractFilterEmptyFromConfig = (
  config?: DiscoveryIndexConfig,
): IndexedMetadataFilters | undefined => {
  if (!config) {
    // throw an error or return default value
    return undefined;
  }
  if (config.features?.dataLoader?.dataFetchArgs?.hasEnoughData) {
    return config.features.dataLoader.dataFetchArgs
      .hasEnoughData as unknown as IndexedMetadataFilters;
  }
  return undefined;
};

const useGetIndexedMDSData = ({
  guidType = 'unregistered_discovery_metadata',
  maxStudies = 10000,
  studyField = 'gen3_discovery',
  discoveryConfig,
}: Partial<GetDataProps>): GetDataResponse => {
  const [mdsData, setMDSData] = useState<Array<JSONObject>>([]);

  const indexKeys = extractIndexArrayFromConfig(discoveryConfig);
  const {
    data,
    isUninitialized,
    isFetching,
    isLoading,
    isSuccess,
    isError: queryIsError,
  } = useGetIndexAggMDSQuery({
    guidType: guidType,
    studyField: studyField,
    offset: 0,
    pageSize: maxStudies,
    indexKeys: indexKeys,
    filterEmpty: extractFilterEmptyFromConfig(discoveryConfig),
  });

  const uidField = discoveryConfig?.minimalFieldMapping?.uid || 'guid';
  const { studiesWithIds, missingIdCount } = useStudiesWithIds(
    data?.data,
    uidField,
  );

  const authz = useAuthzMappings(discoveryConfig);
  const { authMapping, meshAuthzMapping } = authz;

  useDeepCompareEffect(() => {
    if (data && isSuccess && authz.isResolved) {
      // indexed data has not had the commons tag added
      setMDSData(
        prepareStudies(studiesWithIds, {
          discoveryConfig,
          authMapping,
          meshAuthzMapping,
          addCommons: false,
        }),
      );
    } else setMDSData([]);
  }, [
    authMapping,
    data,
    studiesWithIds,
    discoveryConfig,
    isSuccess,
    authz.isResolved,
    meshAuthzMapping,
  ]);

  // derived, not stored: stays in sync with the queries and clears on a successful refetch
  const isError = queryIsError || authz.isError;

  return {
    mdsData,
    missingIdCount,
    isUninitialized,
    isFetching: isFetching || authz.isFetching,
    isLoading: isLoading || authz.isPending,
    isSuccess: isSuccess && authz.isResolved,
    isError,
  };
};

export const useLoadAllIndexedAggMDSData = ({
  pagination,
  searchTerms,
  advancedSearchTerms,
  discoveryConfig,
  guidType = 'discovery_metadata',
  maxStudies = 10000,
  studyField = 'gen3_discovery',
  selectedAccessLevels,
}: DiscoveryDataLoaderProps) =>
  useLoadAllData({
    pagination,
    searchTerms,
    advancedSearchTerms,
    discoveryConfig,
    guidType,
    maxStudies,
    studyField,
    dataHook: useGetIndexedMDSData,
    selectedAccessLevels,
  });
