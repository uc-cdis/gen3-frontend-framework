import type { DiscoveryItemDataHook, DiscoveryItemsDataHook } from '../types';
import {
  useGetItemFromAggMDS,
  useGetItemFromMDS,
  useGetItemFromMDSAndAggMDS,
  useGetItemsFromAggMDS,
  useGetItemsFromMDS,
  useGetItemsFromMDSAndAggMDS,
} from './ItemDataLoader';

const discoveryItemDataLoaders: Record<string, DiscoveryItemDataHook> = {};

export const registerDiscoveryItemDataLoader = (
  name: string,
  dataLoader: DiscoveryItemDataHook,
) => {
  discoveryItemDataLoaders[name] = dataLoader;
};

export const getDiscoveryItemDataLoader = (
  name?: string,
): DiscoveryItemDataHook | undefined => {
  if (name === undefined) {
    console.warn('getDiscoveryItemDataLoader: no name provided');
    return undefined;
  }
  if (!(name in discoveryItemDataLoaders)) {
    console.warn('getDiscoveryItemDataLoader: no data loader found for', name);
    return undefined;
  }
  return discoveryItemDataLoaders[name];
};

export const getDiscoveryItemDataLoaders = (): string[] =>
  Object.keys(discoveryItemDataLoaders);

// Optional plural versions of the item loaders, registered under the same name.
// They load a set of items in one go; a loader without one is run per item.
const discoveryItemsDataLoaders: Record<string, DiscoveryItemsDataHook> = {};

export const registerDiscoveryItemsDataLoader = (
  name: string,
  dataLoader: DiscoveryItemsDataHook,
) => {
  discoveryItemsDataLoaders[name] = dataLoader;
};

export const getDiscoveryItemsDataLoader = (
  name?: string,
): DiscoveryItemsDataHook | undefined =>
  name === undefined ? undefined : discoveryItemsDataLoaders[name];

export const registerDefaultDiscoveryItemDataLoaders = () => {
  registerDiscoveryItemsDataLoader('MDSAllLocal', useGetItemsFromMDS);
  registerDiscoveryItemsDataLoader('AggMDSAllLocal', useGetItemsFromAggMDS);
  registerDiscoveryItemsDataLoader('MDSAndAggMDS', useGetItemsFromMDSAndAggMDS);
  registerDiscoveryItemDataLoader('MDSAllLocal', useGetItemFromMDS);
  registerDiscoveryItemDataLoader('AggMDSAllLocal', useGetItemFromAggMDS);
  registerDiscoveryItemDataLoader('MDSAndAggMDS', useGetItemFromMDSAndAggMDS);
};

registerDefaultDiscoveryItemDataLoaders();
