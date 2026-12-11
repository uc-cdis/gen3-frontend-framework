import {
  type MetadataPaginationParams,
  type MetadataRequestParams,
  type MetadataResponse,
  useGetAggMDSQuery,
  useGetAggMetadataByIdQuery,
  useGetCrosswalkDataQuery,
  useGetDataQuery,
  useGetIndexAggMDSQuery,
  useGetMDSQuery,
  useGetMetadataByIdQuery,
  useGetMetadataByUrlQuery,
  useGetTagsQuery,
  useLazyGetAggMetadataByIdQuery,
  useLazyGetCrosswalkDataQuery,
} from './metadataSlice';

import {
  type CrosswalkEntry,
  type CrosswalkInfo,
  type IndexedMetadataFilters,
} from './types';

import { queryMultipleMDSRecords } from './utils';

export {
  type MetadataPaginationParams,
  type MetadataRequestParams,
  type MetadataResponse,
  type CrosswalkEntry,
  type CrosswalkInfo,
  type IndexedMetadataFilters,
  useGetAggMDSQuery,
  useGetMDSQuery,
  useGetTagsQuery,
  useGetDataQuery,
  useGetMetadataByIdQuery,
  useGetAggMetadataByIdQuery,
  useLazyGetAggMetadataByIdQuery,
  useGetMetadataByUrlQuery,
  useGetCrosswalkDataQuery,
  useLazyGetCrosswalkDataQuery,
  useGetIndexAggMDSQuery,
  queryMultipleMDSRecords,
};
