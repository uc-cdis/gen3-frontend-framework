import type { JSONObject } from '@gen3/core';

export interface Tag {
  category: string;
  name: string;
}

// keeps the first occurrence of each category/name pair; tags without a name are dropped
export const getUniqueTags = (tags: Tag[]): Tag[] => {
  const seen = new Set<string>();
  return tags.filter((tag) => {
    if (!(tag.name?.length > 0)) return false;
    const key = JSON.stringify([tag.category, tag.name]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// If a tag category has the same name as one of the fields on a study,
// the value(s) of that field are returned as tags.
export const getFieldTags = (
  study: JSONObject,
  tagCategories: string[],
): Tag[] =>
  tagCategories.flatMap((category) => {
    if (!(category in study)) return [];
    const value = study[category];
    if (typeof value === 'string') return [{ category, name: value }];
    if (Array.isArray(value))
      return value.map((name) => ({ category, name }) as Tag);
    return [];
  });
