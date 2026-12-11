import type { DiscoveryItemDataHook } from '../types';
import {
  useGetItemFromAggMDS,
  useGetItemFromMDS,
  useGetItemFromMDSAndAggMDS,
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

export const registerDefaultDiscoveryItemDataLoaders = () => {
  registerDiscoveryItemDataLoader('MDSAllLocal', useGetItemFromMDS);
  registerDiscoveryItemDataLoader('AggMDSAllLocal', useGetItemFromAggMDS);
  registerDiscoveryItemDataLoader('MDSAndAggMDS', useGetItemFromMDSAndAggMDS);
};

registerDefaultDiscoveryItemDataLoaders();
