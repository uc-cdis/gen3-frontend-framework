import type { JSONObject } from '@gen3/core';
import type { Tag } from './tags';
import { getFieldTags, getUniqueTags } from './tags';

export interface CombineItemOptions {
  /** names of study fields whose values are added to the study as tags */
  tagCategories?: string[];
}

const getTags = (item: JSONObject | undefined): Tag[] =>
  Array.isArray(item?.tags) ? (item.tags as unknown as Tag[]) : [];

/**
 * Combines a single study loaded from MDS with the same study loaded from
 * Aggregate MDS. Both are expected to already be unpacked study objects
 * (see extractStudy), not raw metadata responses.
 *
 * Aggregate values override MDS values for the same key, except `tags`,
 * which are merged and deduped. Returns the item as is when only one source
 * is available, and undefined when neither is. Does not mutate its inputs.
 */
const combineItem = (
  mdsItem: JSONObject | undefined,
  aggItem: JSONObject | undefined,
  options: CombineItemOptions = {},
): JSONObject | undefined => {
  if (!mdsItem || !aggItem) return mdsItem ?? aggItem;

  const combined: JSONObject = { ...mdsItem, ...aggItem };
  const tags = getUniqueTags([
    ...getTags(mdsItem),
    ...getTags(aggItem),
    ...getFieldTags(combined, options.tagCategories ?? []),
  ]);
  if (tags.length > 0) combined.tags = tags as unknown as JSONObject[];
  return combined;
};

export default combineItem;
