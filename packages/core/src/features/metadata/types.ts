import type { JSONObject } from '../../types';

export interface CrosswalkEntry {
  fromId: string;
  matches: Record<string, string | undefined>;
}

export interface IndexedMetadataFilters {
  limit: number;
  keys: string[];
}

export interface CrosswalkInfo {
  readonly from: string;
  readonly to: Record<string, string>;
}

export interface MetadataFailure {
  id: string;
  /**
   * HTTP status code (e.g. 404) when the server responded with an error,
   * otherwise a status string: the RTK Query FetchBaseQueryError status
   * (e.g. 'FETCH_ERROR', 'PARSING_ERROR'), 'EMPTY_RESPONSE' when the server
   * returned no data, 'EXCEPTION' when the request threw, or 'NOT_FETCHED'
   * when the query was aborted before the id was requested.
   */
  status: number | string;
}

export interface MetadataIdRecord {
  id: string;
  data: JSONObject;
}

export interface FetchOneResult {
  data?: unknown;
  error?: { status: number | string };
}

/** fetches a single url; reports HTTP failures in `error` rather than throwing */
export type FetchOne = (
  url: string,
) => FetchOneResult | PromiseLike<FetchOneResult>;
