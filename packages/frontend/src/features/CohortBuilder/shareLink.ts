import type { IndexedFilterSet } from '@gen3/core';

/** Query-string parameter carrying the URL-encoded, JSON cohort filters. */
export const COHORT_FILTERS_PARAM = 'filters';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Builds a shareable link to the page at `currentUrl`, carrying the filters for every
 * index. Other query parameters are kept; any existing filters parameter is replaced.
 * The JSON is serialized without whitespace/newlines and URL-encoded.
 */
export const buildCohortShareUrl = (
  filters: IndexedFilterSet,
  currentUrl: string,
): string => {
  const url = new URL(currentUrl);
  url.hash = '';
  url.searchParams.set(COHORT_FILTERS_PARAM, JSON.stringify(filters));
  return url.toString();
};

/**
 * Parses the value of the filters query parameter (already URL-decoded by the router).
 * Returns undefined when it is missing or is not an object of
 * `{ [index]: { mode, root } }` filter sets.
 */
export const parseCohortFiltersParam = (
  value: string | string[] | undefined,
): IndexedFilterSet | undefined => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return undefined;
    const valid = Object.values(parsed).every(
      (filterSet) =>
        isPlainObject(filterSet) &&
        typeof filterSet.mode === 'string' &&
        isPlainObject(filterSet.root),
    );
    return valid ? (parsed as unknown as IndexedFilterSet) : undefined;
  } catch {
    return undefined;
  }
};
