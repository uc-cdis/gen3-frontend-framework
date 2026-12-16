import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import { JSONObject } from '../../types';
import { gen3Api } from '../gen3';
import { GEN3_CROSSWALK_API, GEN3_MDS_API } from '../../constants';
import { JSONPath } from 'jsonpath-plus';
import type {
  CrosswalkInfo,
  FetchOneResult,
  IndexedMetadataFilters,
  MetadataFailure,
  MetadataIdRecord,
} from './types';
import { fetchByIds, fetchMDSRecordsByIds } from './utils';

export interface Metadata {
  readonly entries: Array<Record<string, unknown>>;
}

export type CrosswalkArray = Array<CrosswalkInfo>;

interface ToMapping {
  id: string;
  dataPath: string[];
}

interface CrossWalkParams {
  readonly ids: string[];
  readonly toPaths: Array<ToMapping>;
}

export interface MetadataByIdsResponse {
  /** the records that were fetched, in the order the ids were requested */
  records: MetadataIdRecord[];
  /** ids that could not be fetched, with the reason each one failed */
  failures: MetadataFailure[];
}

export interface MetadataResponse {
  data: Array<JSONObject>;
  hits: number;
}

export interface MetadataPaginationParams {
  pageSize: number;
  offset: number;
}

export interface MetadataRequestParams extends MetadataPaginationParams {
  guidType: string;
  studyField: string;
}

interface IndexedMetadataRequestParams extends MetadataRequestParams {
  indexKeys: Array<string>;
  filterEmpty?: IndexedMetadataFilters;
}

const HasEnoughData = (
  data: Record<string, any>,
  keys: string[],
  limit: number,
) => {
  const numEmptyKeys = keys.filter(
    (k) =>
      Object.hasOwn(data, k) &&
      typeof data[k] === 'string' &&
      data[k].trim() === '',
  ).length;
  return numEmptyKeys < limit;
};

/**
 * Defines metadataApi service using a base URL and expected endpoints. Derived from gen3Api core API.
 *
 * @param endpoints - Defines endpoints used in discovery page
 *  @param getAggMDS - Queries aggregate metadata service
 *    @see https://github.com/uc-cdis/metadata-service/blob/master/docs/agg_mds.md
 *    @see https://petstore.swagger.io/?url=https://raw.githubusercontent.com/uc-cdis/metadata-service/master/docs/openapi.yaml#/Aggregate/get_aggregate_metadata_aggregate_metadata_get
 *  @param getMDS - Queries normal metadata service
 *    @see https://petstore.swagger.io/?url=https://raw.githubusercontent.com/uc-cdis/metadata-service/master/docs/openapi.yaml#/Query/search_metadata_metadata_get
 *  @param getIndexAggMDS - queries the Aggregate Metadata service and returns all common passed in indexKeys
 *  @param getTags - Probably refering to Aggregate metadata service summary statistics query
 *    @see https://petstore.swagger.io/?url=https://raw.githubusercontent.com/uc-cdis/metadata-service/master/docs/openapi.yaml#/Aggregate/get_aggregate_tags_aggregate_tags_get
 *  @param getData - Looks like a duplicate of getMDS handler. unused in ./frontend package
 *  @param getCrosswalkData - Maps ids from one source to another
 * @returns: A guppy download API for fetching bulk metadata
 */
type ItemEndpoint = 'getMetadataById' | 'getAggMetadataById';

// the record of a single item endpoint, when that endpoint has it cached
const getCachedItem = (
  state: unknown,
  endpoint: ItemEndpoint,
  id: string,
): JSONObject | undefined =>
  metadataApi.endpoints[endpoint].select(id)(state as never).data;

// stores records as the cached result of the single item endpoint, so a later
// by id query (e.g. the details of one of the records) does not fetch again
const seedItemCache = (
  dispatch: BaseQueryApi['dispatch'],
  endpoint: ItemEndpoint,
  records: MetadataIdRecord[],
): void => {
  records.forEach(({ id, data }) => {
    dispatch(
      endpoint === 'getAggMetadataById'
        ? metadataApi.util.upsertQueryData('getAggMetadataById', id, data)
        : metadataApi.util.upsertQueryData('getMetadataById', id, data),
    );
  });
};

/**
 * Gets a set of records by id from the MDS or the aggregate MDS. Ids that the
 * single item endpoint already has cached are not fetched again, and fetched
 * records are added to that cache. The result is the same as fetching every id.
 */
const getMetadataByIdsResult = async (
  ids: string[],
  endpoint: ItemEndpoint,
  queryApi: Pick<BaseQueryApi, 'signal' | 'getState' | 'dispatch'>,
  fetchWithBQ: (arg: {
    url: string;
  }) => FetchOneResult | PromiseLike<FetchOneResult>,
): Promise<{ data: MetadataByIdsResponse }> => {
  const uniqueIds = [...new Set(ids)];
  const state = queryApi.getState();
  const cached = new Map<string, JSONObject>();
  const toFetch: string[] = [];
  uniqueIds.forEach((id) => {
    const item = getCachedItem(state, endpoint, id);
    if (item) cached.set(id, item);
    else toFetch.push(id);
  });

  const { records: fetched, failures } = await fetchMDSRecordsByIds(
    toFetch,
    endpoint === 'getAggMetadataById',
    (url) => fetchWithBQ({ url }),
    queryApi.signal,
  );
  seedItemCache(queryApi.dispatch, endpoint, fetched);

  const fetchedById = new Map(fetched.map(({ id, data }) => [id, data]));
  const records = uniqueIds.flatMap((id) => {
    const data = cached.get(id) ?? fetchedById.get(id);
    return data ? [{ id, data }] : [];
  });
  return { data: { records, failures } };
};

// maps the values found at each path of a metadata record to the path's id
const toCrosswalkInfo = (
  id: string,
  record: JSONObject,
  toPaths: ToMapping[],
): CrosswalkInfo => ({
  from: id,
  to: toPaths.reduce(
    (acc, path) => {
      acc[path.id] =
        JSONPath<string>({
          json: record as Record<string, any>,
          path: `$.[${path.dataPath}]`,
          resultType: 'value',
        })?.[0] ?? 'n/a';
      return acc;
    },
    {} as Record<string, string>,
  ),
});

export const metadataApi = gen3Api.injectEndpoints({
  endpoints: (builder) => ({
    getAggMDS: builder.query<MetadataResponse, MetadataRequestParams>({
      query: ({ offset, pageSize }: MetadataRequestParams) => {
        return `${GEN3_MDS_API}/aggregate/metadata?flatten=true&pagination=true&offset=${offset}&limit=${pageSize}`;
      },
      transformResponse: (response: Record<string, any>, _meta, params) => {
        return {
          data: response.results.map((x: JSONObject) => {
            const objValues = Object.values(x);
            const firstValue = objValues
              ? (objValues.at(0) as JSONObject)
              : undefined;
            return firstValue ? firstValue[params.studyField] : undefined;
          }),
          hits: response.pagination.hits,
        };
      },
    }),
    getIndexAggMDS: builder.query<
      MetadataResponse,
      IndexedMetadataRequestParams
    >({
      query: ({ pageSize }: IndexedMetadataRequestParams) => {
        return `${GEN3_MDS_API}/aggregate/metadata?limit=${pageSize}`;
      },
      transformResponse: (response: Record<string, any>, _meta, params) => {
        const dataFromIndexes = params.indexKeys.reduce(
          (acc, key) => {
            if (response[key]) {
              acc.push(...response[key]);
            }
            return acc;
          },
          [] as Array<Record<string, any>>,
        );

        return {
          data: (
            dataFromIndexes.map((x: JSONObject) => {
              const objValues = Object.values(x);
              const objIds = Object.keys(x);
              let firstValue = objValues
                ? (objValues.at(0) as JSONObject)
                : undefined;

              if (params?.filterEmpty) {
                // remove any data that has < limit if defined
                if (
                  firstValue &&
                  !HasEnoughData(
                    firstValue[params.studyField] as Record<string, any>,
                    params.filterEmpty.keys,
                    params.filterEmpty.limit,
                  )
                )
                  firstValue = undefined;
              }
              return firstValue
                ? {
                    gen3MDSGUID: objIds.at(0),
                    ...(firstValue[params.studyField] as Record<string, any>),
                  }
                : undefined;
            }) as JSONObject[]
          ).filter((x: JSONObject | undefined) => x !== undefined),
          hits: dataFromIndexes.length,
        };
      },
    }),
    getMDS: builder.query<MetadataResponse, MetadataRequestParams>({
      query: ({ guidType, offset, pageSize }) => {
        return `${GEN3_MDS_API}/metadata?data=True&_guid_type=${guidType}&limit=${pageSize}&offset=${offset}`;
      },
      transformResponse: (response: Record<string, any>, _meta) => {
        return {
          data: Object.keys(response).map((guid) => response[guid]),
          hits: Object.keys(response).length,
        };
      },
    }),
    getTags: builder.query<Metadata, string>({
      query: () => 'tags',
    }),
    getData: builder.query<Metadata, string>({
      query: (params) => ({ url: `metadata?${params}` }),
    }),
    getMetadataById: builder.query<JSONObject, string>({
      query: (params) => ({ url: `${GEN3_MDS_API}/metadata/${params}` }),
    }),
    getAggMetadataById: builder.query<JSONObject, string>({
      query: (params) => ({
        url: `${GEN3_MDS_API}/aggregate/metadata/guid/${params}`,
      }),
    }),
    getMetadataByUrl: builder.query<JSONObject, string>({
      query: (url) => ({ url: url }),
    }),
    // get metadata from a set of ids, from MDS
    getMetadataByIds: builder.query<MetadataByIdsResponse, string[]>({
      queryFn: (ids, queryApi, _extraOptions, fetchWithBQ) =>
        getMetadataByIdsResult(ids, 'getMetadataById', queryApi, fetchWithBQ),
    }),
    // get metadata from a set of ids, from the aggregate MDS
    getAggMetadataByIds: builder.query<MetadataByIdsResponse, string[]>({
      queryFn: (ids, queryApi, _extraOptions, fetchWithBQ) =>
        getMetadataByIdsResult(
          ids,
          'getAggMetadataById',
          queryApi,
          fetchWithBQ,
        ),
    }),
    getCrosswalkData: builder.query<CrosswalkArray, CrossWalkParams>({
      queryFn: async (arg, queryApi, _extraOptions, fetchWithBQ) => {
        const { records, failures } = await fetchByIds(
          `${GEN3_CROSSWALK_API}/metadata`,
          arg.ids,
          (url) => fetchWithBQ({ url }),
          queryApi.signal,
        );
        if (failures.length > 0) {
          console.warn(
            'Crosswalk data could not be fetched for ids:',
            failures.map(({ id, status }) => `${id} (${status})`).join(', '),
          );
        }
        return {
          data: records.map(({ id, data }) =>
            toCrosswalkInfo(id, data, arg.toPaths),
          ),
        };
      },
    }),
  }),
});

export const {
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
} = metadataApi;
