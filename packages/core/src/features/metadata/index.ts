import {
  type MetadataByIdsResponse,
  type MetadataPaginationParams,
  type MetadataRequestParams,
  type MetadataResponse,
  useGetAggMDSQuery,
  useGetAggMetadataByIdQuery,
  useGetAggMetadataByIdsQuery,
  useGetCrosswalkDataQuery,
  useGetDataQuery,
  useGetIndexAggMDSQuery,
  useGetMDSQuery,
  useGetMetadataByIdQuery,
  useGetMetadataByIdsQuery,
  useGetMetadataByUrlQuery,
  useGetTagsQuery,
  useLazyGetAggMetadataByIdQuery,
  useLazyGetCrosswalkDataQuery,
} from './metadataSlice';

import {
  type CrosswalkEntry,
  type CrosswalkInfo,
  type IndexedMetadataFilters,
  type MetadataFailure,
} from './types';

import { queryMultipleMDSRecords } from './utils';

export {
  type MetadataPaginationParams,
  type MetadataRequestParams,
  type MetadataResponse,
  type MetadataByIdsResponse,
  type CrosswalkEntry,
  type CrosswalkInfo,
  type MetadataFailure,
  type IndexedMetadataFilters,
  useGetAggMDSQuery,
  useGetMDSQuery,
  useGetTagsQuery,
  useGetDataQuery,
  useGetMetadataByIdQuery,
  useGetMetadataByIdsQuery,
  useGetAggMetadataByIdsQuery,
  useGetAggMetadataByIdQuery,
  useLazyGetAggMetadataByIdQuery,
  useGetMetadataByUrlQuery,
  useGetCrosswalkDataQuery,
  useLazyGetCrosswalkDataQuery,
  useGetIndexAggMDSQuery,
  queryMultipleMDSRecords,
};
