import { useMemo } from 'react';
import type { JSONObject } from '@gen3/core';
import {
  useGetAggMetadataByIdQuery,
  useGetMetadataByIdQuery,
} from '@gen3/core';
import {
  createRawItemLoader,
  withItemProcessing,
} from './itemDataLoaderFactory';
import type { DiscoveryItemDataHook } from '../types';
import { combineItem, getCombineDataOptions } from './preProcessData';

const useRawItemFromMDS = createRawItemLoader(useGetMetadataByIdQuery);
const useRawItemFromAggMDS = createRawItemLoader(useGetAggMetadataByIdQuery);

/**
 * Loads an item from both MDS and Aggregate MDS and merges the results.
 * Aggregate MDS values override MDS values for the same key.
 * Succeeds if either source succeeds; errors only if both fail
 * (an item may legitimately be missing from one of the two).
 */
const useRawItemFromMDSAndAggMDS: DiscoveryItemDataHook = (props) => {
  const mds = useRawItemFromMDS(props);
  const agg = useRawItemFromAggMDS(props);
  const mdsData = mds.data;
  const aggData = agg.data;
  const discoveryConfig = props?.discoveryConfig;
  const data = useMemo(
    (): JSONObject | undefined =>
      combineItem(mdsData, aggData, getCombineDataOptions(discoveryConfig)),
    [mdsData, aggData, discoveryConfig],
  );

  return {
    data,
    isFetching: mds.isFetching || agg.isFetching,
    isLoading: mds.isLoading || agg.isLoading,
    isUninitialized: mds.isUninitialized && agg.isUninitialized,
    isSuccess: mds.isSuccess || agg.isSuccess,
    isError: mds.isError && agg.isError,
    error: mds.isError && agg.isError ? (mds.error ?? agg.error) : undefined,
  };
};

export const useGetItemFromMDS = withItemProcessing(useRawItemFromMDS);
export const useGetItemFromAggMDS = withItemProcessing(useRawItemFromAggMDS);
export const useGetItemFromMDSAndAggMDS = withItemProcessing(
  useRawItemFromMDSAndAggMDS,
);
