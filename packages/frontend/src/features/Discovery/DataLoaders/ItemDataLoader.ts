import { useMemo } from 'react';
import {
  useGetAggMetadataByIdQuery,
  useGetMetadataByIdQuery,
} from '@gen3/core';
import {
  createRawItemLoader,
  withItemProcessing,
} from './itemDataLoaderFactory';
import type { DiscoveryItemDataHook } from '../types';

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

  // memoized: a new object every render would retrigger consumers' effects
  const mdsData = mds.data;
  const aggData = agg.data;
  const data = useMemo(
    () =>
      mdsData !== undefined || aggData !== undefined
        ? { ...mdsData, ...aggData }
        : undefined,
    [mdsData, aggData],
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
