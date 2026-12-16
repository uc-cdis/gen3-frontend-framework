import type { ReactElement } from 'react';
import { useEffect, useRef } from 'react';
import type { JSONObject } from '@gen3/core';
import type { DiscoveryItemDataHook } from '../types';

interface ItemDetailsLoaderProps {
  guid: string;
  useItemData: DiscoveryItemDataHook;
  onLoaded: (data: JSONObject) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  /** the request failed, or finished without returning an item */
  onError?: () => void;
}

/**
 * Renders nothing. Calls the configured item loader hook for a single guid
 * and reports the loaded item via onLoaded. Mount with a new key per request
 * so each selection gets a fresh query and never reports a previous item's
 * data. Each mount reports at most once (and reports a failure at most once), so
 * a hook that returns a new data/error object every render cannot cause a
 * render loop through onLoaded.
 */
const ItemDetailsLoader = ({
  guid,
  useItemData,
  onLoaded,
  onLoadingChange,
  onError,
}: ItemDetailsLoaderProps): ReactElement | null => {
  const { data, isSuccess, isLoading, isFetching, isError, error } =
    useItemData({ guid });

  const isBusy = isLoading || isFetching;
  useEffect(() => {
    onLoadingChange?.(isBusy);
    // clear the indicator if this loader is replaced or unmounted mid-request
    return () => onLoadingChange?.(false);
  }, [isBusy, onLoadingChange]);

  // latest callback without making it an effect dependency
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  const reportedRef = useRef(false);
  useEffect(() => {
    if (reportedRef.current || !isSuccess || isFetching || !data) return;
    reportedRef.current = true;
    onLoadedRef.current(data);
  }, [data, isSuccess, isFetching]);

  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // a failed request, or one that finished without an item (not found)
  const failed = isError || (isSuccess && !isFetching && !data);
  const failureReportedRef = useRef(false);
  useEffect(() => {
    if (!failed || failureReportedRef.current) return;
    failureReportedRef.current = true;
    console.error('Failed to load item details', guid, error);
    onErrorRef.current?.();
  }, [failed, error, guid]);

  return null;
};

export default ItemDetailsLoader;
