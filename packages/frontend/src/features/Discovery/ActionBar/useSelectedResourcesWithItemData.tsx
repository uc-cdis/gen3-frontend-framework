import type { ReactElement } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type { JSONObject } from '@gen3/core';
import type {
  DiscoveryIndexConfig,
  DiscoveryItemDataHook,
  DiscoveryItemsDataHook,
  DiscoveryItemsDataHookResponse,
} from '../types';
import ItemDetailsLoader from '../DiscoveryTable/ItemDetailsLoader';

/** how many items are requested at the same time by the single item loaders */
const MAX_CONCURRENT_LOADS = 10;

const NO_ITEMS: DiscoveryItemsDataHookResponse = {
  data: [],
  failures: [],
  isFetching: false,
  isLoading: false,
  isUninitialized: true,
  isSuccess: false,
  isError: false,
};

/** stands in for the items hook when there is none, so hooks are always called */
const useNoItems: DiscoveryItemsDataHook = () => NO_ITEMS;

export interface UseSelectedResourcesWithItemDataArgs {
  selectedResources: Array<Record<string, unknown>>;
  /** field holding the guid used to request the item */
  uidField: string;
  /**
   * Loads all the items in one go. Preferred over useItemData when both are
   * set. Must not change during the life of the component.
   */
  useItemsData?: DiscoveryItemsDataHook;
  /** loads a single item; run once per selected resource */
  useItemData?: DiscoveryItemDataHook;
  discoveryConfig?: DiscoveryIndexConfig;
}

export interface SelectedResourcesWithItemData {
  /** the selected resources, merged with their loaded item data where available */
  resources: Array<Record<string, unknown>>;
  /** true while item data is still being loaded for some selected resource */
  isLoading: boolean;
  /** guids whose item data could not be loaded; their resources are used as is */
  failedIds: string[];
  /** renders the single item loaders: must be rendered by the caller */
  loaders: ReactElement | null;
}

const getGuid = (
  resource: Record<string, unknown>,
  uidField: string,
): string | undefined => {
  const guid = resource[uidField];
  if (typeof guid === 'string') return guid === '' ? undefined : guid;
  if (typeof guid === 'number') return String(guid);
  return undefined;
};

/**
 * Loads the item data of the selected resources, so actions work on the full
 * study data and not only on the data the table loaded.
 *
 * With an items hook (useItemsData) all the selected items are loaded in one
 * query. Otherwise the single item hook is run for each guid: hooks cannot be
 * called in a loop, so it is run inside one ItemDetailsLoader per guid, and
 * `loaders` must be rendered by the caller. Items loaded by the single item
 * hooks are kept for the lifetime of the hook.
 *
 * A resource that cannot be loaded falls back to the data it already has and
 * is reported in `failedIds`.
 */
export const useSelectedResourcesWithItemData = ({
  selectedResources,
  uidField,
  useItemsData,
  useItemData,
  discoveryConfig,
}: UseSelectedResourcesWithItemDataArgs): SelectedResourcesWithItemData => {
  const [items, setItems] = useState<Record<string, JSONObject>>({});
  const [failed, setFailed] = useState<Record<string, true>>({});

  const onLoaded = useCallback((guid: string, item: JSONObject) => {
    setItems((prev) => ({ ...prev, [guid]: item }));
  }, []);
  const onError = useCallback((guid: string) => {
    setFailed((prev) => ({ ...prev, [guid]: true }));
  }, []);

  const guids = useMemo(
    () =>
      useItemsData || useItemData
        ? [
            ...new Set(
              selectedResources
                .map((resource) => getGuid(resource, uidField))
                .filter((guid): guid is string => guid !== undefined),
            ),
          ]
        : [],
    [selectedResources, uidField, useItemsData, useItemData],
  );

  // the items hook: the same function for the life of the component
  const batch = (useItemsData ?? useNoItems)({ guids, discoveryConfig });
  const batchItems = useMemo(
    () =>
      useItemsData
        ? Object.fromEntries(batch.data.map(({ id, data }) => [id, data]))
        : {},
    [useItemsData, batch.data],
  );
  const batchLoading =
    Boolean(useItemsData) && (batch.isLoading || batch.isFetching);

  // the single item path
  const pending = useMemo(
    () =>
      useItemsData
        ? []
        : guids.filter((guid) => !(guid in items) && !(guid in failed)),
    [useItemsData, guids, items, failed],
  );

  const itemsByGuid = useItemsData ? batchItems : items;
  const failedIds = useMemo(() => {
    if (useItemsData) {
      // a query that failed as a whole fails every item
      if (batch.isError) return guids;
      const failedInBatch = new Set(batch.failures.map(({ id }) => id));
      return guids.filter((guid) => failedInBatch.has(guid));
    }
    return guids.filter((guid) => guid in failed);
  }, [useItemsData, batch.isError, batch.failures, guids, failed]);

  const resources = useMemo(
    () =>
      selectedResources.map((resource) => {
        const guid = getGuid(resource, uidField);
        const item = guid !== undefined ? itemsByGuid[guid] : undefined;
        // the item may not contain the uid field, which the exports key off
        return guid !== undefined && item
          ? { ...resource, ...item, [uidField]: guid }
          : resource;
      }),
    [selectedResources, itemsByGuid, uidField],
  );

  const loaders = useMemo(
    () =>
      useItemData && !useItemsData && pending.length > 0 ? (
        <>
          {pending.slice(0, MAX_CONCURRENT_LOADS).map((guid) => (
            <ItemDetailsLoader
              key={guid}
              guid={guid}
              useItemData={useItemData}
              onLoaded={(item) => onLoaded(guid, item)}
              onError={() => onError(guid)}
            />
          ))}
        </>
      ) : null,
    [pending, useItemData, useItemsData, onLoaded, onError],
  );

  return {
    resources,
    isLoading: useItemsData ? batchLoading : pending.length > 0,
    failedIds,
    loaders,
  };
};
