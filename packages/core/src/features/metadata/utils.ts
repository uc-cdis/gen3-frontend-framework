import { GEN3_MDS_API } from '../../constants';
import type { JSONObject } from '../../types';
import type { HttpMethod } from '../../utils';
import { fetchJSONDataFromURL, HTTPError } from '../../utils';
import type { FetchOne, MetadataFailure, MetadataIdRecord } from './types';

const METADATA_BY_IDS_CONCURRENCY = 15;

/** base url of the MDS, or of the aggregate MDS, record by id endpoint */
export const getMDSBaseUrl = (useAggMDS: boolean = false): string =>
  useAggMDS
    ? `${GEN3_MDS_API}/aggregate/metadata/guid`
    : `${GEN3_MDS_API}/metadata`;

/**
 * Fetches `${baseUrl}/${id}` for each unique id, with limited concurrency.
 * Returns the records that were fetched, with their ids, in the order the ids
 * were requested, plus a failure entry for every id that could not be fetched.
 * Never fails as a whole: a partial result is a successful result.
 */
export const fetchByIds = async (
  baseUrl: string,
  ids: ReadonlyArray<string>,
  fetchOne: FetchOne,
  signal?: AbortSignal,
): Promise<{ records: MetadataIdRecord[]; failures: MetadataFailure[] }> => {
  const uniqueIds = [...new Set(ids)];
  // indexed by position so the output keeps the order of ids
  const fetched = Array.from<JSONObject | undefined>({
    length: uniqueIds.length,
  }).fill(undefined);
  const statuses = Array.from<number | string | undefined>({
    length: uniqueIds.length,
  }).fill(undefined);
  let next = 0;

  // simple worker pool: each worker takes the next unfetched id
  const worker = async (): Promise<void> => {
    while (next < uniqueIds.length && !signal?.aborted) {
      const index = next++;
      try {
        const response = await fetchOne(`${baseUrl}/${uniqueIds[index]}`);
        if (response.error) {
          statuses[index] = response.error.status;
        } else if (response.data) {
          fetched[index] = response.data as JSONObject;
        } else {
          statuses[index] = 'EMPTY_RESPONSE';
        }
      } catch (error) {
        statuses[index] = 'EXCEPTION';
        console.warn(`Failed to fetch metadata for ${uniqueIds[index]}`, error);
      }
    }
  };

  await Promise.all(
    Array.from(
      { length: Math.min(METADATA_BY_IDS_CONCURRENCY, uniqueIds.length) },
      worker,
    ),
  );

  const records: MetadataIdRecord[] = [];
  const failures: MetadataFailure[] = [];
  uniqueIds.forEach((id, index) => {
    const item = fetched[index];
    if (item) records.push({ id, data: item });
    else failures.push({ id, status: statuses[index] ?? 'NOT_FETCHED' });
  });
  return { records, failures };
};

/**
 * The one function for fetching a set of records from MDS, or from the
 * aggregate MDS, by id. Callers supply how a single url is fetched.
 */
export const fetchMDSRecordsByIds = (
  ids: ReadonlyArray<string>,
  useAggMDS: boolean,
  fetchOne: FetchOne,
  signal?: AbortSignal,
) => fetchByIds(getMDSBaseUrl(useAggMDS), ids, fetchOne, signal);

/**
 * Fetches a set of MDS (or aggregate MDS) records by id outside of RTK Query.
 * Returns the fetched records keyed by id; ids that failed are left out.
 */
export const queryMultipleMDSRecords = async (
  guids: ReadonlyArray<string>,
  useAggMDS: boolean = false,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> => {
  const fetchOne: FetchOne = async (url) => {
    try {
      return {
        data: await fetchJSONDataFromURL(
          url,
          false,
          'GET' as HttpMethod,
          undefined,
          signal,
        ),
      };
    } catch (error) {
      if (error instanceof HTTPError)
        return { error: { status: error.status } };
      throw error;
    }
  };

  const { records, failures } = await fetchMDSRecordsByIds(
    guids,
    useAggMDS,
    fetchOne,
    signal,
  );
  if (failures.length > 0) {
    console.warn(
      'MDS records could not be fetched for ids:',
      failures.map(({ id, status }) => `${id} (${status})`).join(', '),
    );
  }
  return Object.fromEntries(records.map(({ id, data }) => [id, data]));
};
