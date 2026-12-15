import { useMemo } from 'react';
import type { JSONObject } from '@gen3/core';
import {
  useGetAggMetadataByIdQuery,
  useGetAggMetadataByIdsQuery,
  useGetMetadataByIdQuery,
  useGetMetadataByIdsQuery,
} from '@gen3/core';
import {
  createRawItemLoader,
  createRawItemsLoader,
  withItemProcessing,
  withItemsProcessing,
} from './itemDataLoaderFactory';
import type { DiscoveryItemDataHook, DiscoveryItemsDataHook } from '../types';
import {
  combineItem,
  combineItemRecords,
  getCombineDataOptions,
} from './preProcessData';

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

// the plural versions load a set of items in one query. Items that the single
// item hooks already loaded are not requested again, and the other way around.
const useRawItemsFromMDS = createRawItemsLoader(useGetMetadataByIdsQuery);
const useRawItemsFromAggMDS = createRawItemsLoader(useGetAggMetadataByIdsQuery);

/**
 * Loads items from both MDS and Aggregate MDS and merges the items with the
 * same id. Aggregate MDS values override MDS values for the same key.
 * An id fails only if it is missing from both sources (an item may
 * legitimately be missing from one of the two).
 */
const useRawItemsFromMDSAndAggMDS: DiscoveryItemsDataHook = (props) => {
  const mds = useRawItemsFromMDS(props);
  const agg = useRawItemsFromAggMDS(props);
  const mdsData = mds.data;
  const aggData = agg.data;
  const discoveryConfig = props.discoveryConfig;

  const data = useMemo(
    () =>
      combineItemRecords(
        mdsData,
        aggData,
        getCombineDataOptions(discoveryConfig),
      ),
    [mdsData, aggData, discoveryConfig],
  );
  const mdsFailures = mds.failures;
  const aggFailures = agg.failures;
  const failures = useMemo(() => {
    const found = new Set(data.map(({ id }) => id));
    const seen = new Set<string>();
    return [...mdsFailures, ...aggFailures].filter(({ id }) => {
      if (found.has(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [data, mdsFailures, aggFailures]);

  return {
    data,
    failures,
    isFetching: mds.isFetching || agg.isFetching,
    isLoading: mds.isLoading || agg.isLoading,
    isUninitialized: mds.isUninitialized && agg.isUninitialized,
    isSuccess: mds.isSuccess || agg.isSuccess,
    isError: mds.isError && agg.isError,
    error: mds.isError && agg.isError ? (mds.error ?? agg.error) : undefined,
  };
};

export const useGetItemsFromMDS = withItemsProcessing(useRawItemsFromMDS);
export const useGetItemsFromAggMDS = withItemsProcessing(useRawItemsFromAggMDS);
export const useGetItemsFromMDSAndAggMDS = withItemsProcessing(
  useRawItemsFromMDSAndAggMDS,
);
